# Weasel — a foto da cena por quadros (weasel cena.tscn --godot-check --foto). Roda com janela (a foto precisa
# desenhar), num projeto temporário com uma cópia da pasta da cena:
#   godot --path <projeto> -s res://<pasta>/weasel_foto.gd -- res://<pasta>/cena.tscn <pasta das fotos>
#
# Cada quadro de cada animação (as espelhadas também) é mostrado com o mostrar_quadro() do ajudante, num SubViewport
# com o filtro de pixel e um fundo de uma cor só, e o retângulo do quadro (a posição do Sprite + offset − metade do
# tamanho, com centered; o flip_h espelha a imagem dentro dele) é gravado num PNG. Com cada variante ligada (um
# adesivo ou uma folha inteira), o primeiro quadro e o do meio de cada animação. Para cada foto, uma linha
# "weasel-foto: {…}" diz o que o Godot mostrou: a folha, a animação e o quadro do Sprite e de cada adesivo à mostra, e o
# espelhado. A linha de comando monta o mesmo quadro a partir das folhas e compara (docs/planos/foto-no-godot.md).
extends SceneTree

# o fundo das fotos: uma cor que os desenhos quase nunca usam, a mesma da conta da linha de comando
const FUNDO := Color8(64, 96, 128)

var saida := ""


func _initialize() -> void:
	_rodar.call_deferred()


func _rodar() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() < 2:
		print("weasel-foto: erro: diga a cena e a pasta das fotos")
		quit(1)
		return
	var caminho: String = args[0] if args[0].begins_with("res://") else "res://" + args[0]
	saida = args[1]
	if caminho.ends_with(".tres"):
		var ts := load(caminho) as TileSet
		if ts == null:
			print("weasel-foto: erro: o TileSet não carrega")
			quit(1)
			return
		await _tileset(ts)
		return
	var pk := load(caminho) as PackedScene
	if pk == null:
		print("weasel-foto: erro: a cena não carrega")
		quit(1)
		return
	var raiz := pk.instantiate()
	var ap: AnimationPlayer = null
	for no in raiz.find_children("*", "AnimationPlayer", true, false):
		if no.has_method("variante") and no.has_method("mostrar_quadro"):
			ap = no
			break
	var base: Node = ap.get_node_or_null(ap.root_node) if ap else null
	var sp: AnimatedSprite2D = base.get_node_or_null("Sprite") as AnimatedSprite2D if base else null
	if sp == null or sp.sprite_frames == null:
		# a cena com esqueleto (rig=bones): a linha de comando deixa ao lado da cena a lista das animações e o tamanho
		# do desenho (foto_lista.json); sem ela, não há o que fotografar
		var lista_res := caminho.get_base_dir().path_join("foto_lista.json")
		if FileAccess.file_exists(lista_res):
			await _esqueleto(raiz, lista_res)
			return
		print("weasel-foto: sem-sprite")
		quit(0)
		return
	# o tamanho do maior quadro: o SubViewport tem três vezes isso, com a cena no meio
	var maior := Vector2i.ONE
	for an in sp.sprite_frames.get_animation_names():
		for i in sp.sprite_frames.get_frame_count(an):
			var s := Vector2i(sp.sprite_frames.get_frame_texture(an, i).get_size())
			maior = Vector2i(maxi(maior.x, s.x), maxi(maior.y, s.y))
	var vp := SubViewport.new()
	vp.size = maior * 3
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	root.add_child(vp)
	var fundo := ColorRect.new()
	fundo.color = FUNDO
	fundo.size = Vector2(vp.size)
	vp.add_child(fundo)
	vp.add_child(raiz)
	raiz.position = Vector2(maior * 3 / 2)
	ap.stop()
	var nomes: Array = []
	for n in ap.get_animation_list():
		if n != &"RESET" and ap.quadros(n) > 0:
			nomes.append(n)
	var adesivos: Array = []
	for no in base.get_children():
		if no is AnimatedSprite2D and String(no.name).begins_with("Adesivo_"):
			adesivos.append(String(no.name).substr(8))
	var variantes: Array = [""] + adesivos + ap.get_meta("folhas", {}).keys()
	var i := 0
	for v in variantes:
		if v != "":
			ap.variante(v, true)
		for n in nomes:
			var q: int = ap.quadros(n)
			var quais: Array = range(q) if v == "" else ([0] if q < 2 else [0, q / 2])
			for f in quais:
				ap.mostrar_quadro(n, f)
				await RenderingServer.frame_post_draw
				await RenderingServer.frame_post_draw
				var img := vp.get_texture().get_image()
				var info := {"i": i, "anim": String(n), "f": f, "v": v, "sprite": _mostra(sp)}
				var r := _retangulo(sp)
				info["rect"] = [r.position.x, r.position.y, r.size.x, r.size.y]
				# onde o quadro começa, sem arredondar: com meio ponto, o Godot desenha cada ponto entre dois da tela
				var o0 := _origem(sp)
				info["origem"] = [o0.x, o0.y]
				var ads: Array = []
				for a in adesivos:
					var no := base.get_node_or_null("Adesivo_" + a) as AnimatedSprite2D
					if no != null and no.visible and no.sprite_frames != null:
						var m := _mostra(no)
						m["nome"] = a
						var ra := _retangulo(no)
						m["rect"] = [ra.position.x, ra.position.y, ra.size.x, ra.size.y]
						ads.append(m)
				info["adesivos"] = ads
				# com 1 ponto a mais em volta, para a comparação poder andar um ponto quando o quadro fica em meio ponto
				img.get_region(r.grow(1)).save_png(saida.path_join("f_%d.png" % i))
				print("weasel-foto: " + JSON.stringify(info))
				i += 1
		if v != "":
			ap.variante(v, false)
	print("weasel-foto: fim: %d fotos" % i)
	quit(0)


# A cena com esqueleto (etapa 2): cada quadro de cada animação, pelo AnimationPlayer parado no tempo do quadro, numa
# foto do tamanho do desenho (com 1 ponto a mais em volta). A raiz do personagem fica onde o ponto raiz do desenho
# cai (rx, ry); o filtro é o da cena (o linear de sempre, com as peças giradas). foto_lista.json:
# {"w": …, "h": …, "rx": …, "ry": …, "anims": [[nome, quadros, fps], …]}
func _esqueleto(raiz: Node, lista_res: String) -> void:
	var dados: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(lista_res))
	var aps: Array = raiz.find_children("*", "AnimationPlayer", true, false)
	if aps.is_empty():
		print("weasel-foto: erro: a cena com esqueleto não tem AnimationPlayer")
		quit(1)
		return
	var ap: AnimationPlayer = aps[0]
	var m := 4
	var w := int(dados["w"])
	var h := int(dados["h"])
	var vp := SubViewport.new()
	vp.size = Vector2i(w + 2 * m, h + 2 * m)
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(vp)
	var fundo := ColorRect.new()
	fundo.color = FUNDO
	fundo.size = Vector2(vp.size)
	vp.add_child(fundo)
	vp.add_child(raiz)
	raiz.position = Vector2(m + float(dados["rx"]), m + float(dados["ry"]))
	var i := 0
	for a in dados["anims"]:
		var n := StringName(a[0])
		if not ap.has_animation(n):
			print("weasel-foto: " + JSON.stringify({"i": -1, "anim": String(n), "falta": true}))
			continue
		for f in int(a[1]):
			ap.play(n)
			ap.seek(f / float(a[2]) + 0.0002, true)
			ap.pause()
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			var img := vp.get_texture().get_image()
			img.get_region(Rect2i(m - 1, m - 1, w + 2, h + 2)).save_png(saida.path_join("f_%d.png" % i))
			print("weasel-foto: " + JSON.stringify({"i": i, "anim": String(n), "f": f, "esqueleto": true}))
			i += 1
	print("weasel-foto: fim: %d fotos" % i)
	quit(0)


# O TileSet (etapa 3): cada bloco numa célula de um TileMapLayer, com uma célula vazia entre um e outro, e, para cada
# terreno, um retângulo (5 por 4) e um anel (8 por 6) pintados com o pincel de terreno, numa foto só (f_0.png), com o
# filtro de pixel. Uma linha por bloco diz o nome, o lugar na folha e o retângulo dele na foto; uma por terreno, onde
# ficou a pintura. A linha de comando compara cada bloco com o quadrado dele na folha (docs/planos/foto-no-godot.md)
func _tileset(ts: TileSet) -> void:
	var tam := Vector2i(ts.tile_size)
	var tem_nome := ts.get_custom_data_layers_count() > 0 and ts.get_custom_data_layer_name(0) == "nome"
	var blocos: Array = []
	var passo := 2
	for s in ts.get_source_count():
		var sid := ts.get_source_id(s)
		var src := ts.get_source(sid) as TileSetAtlasSource
		if src == null:
			continue
		for i in src.get_tiles_count():
			var at := src.get_tile_id(i)
			var sz := src.get_tile_size_in_atlas(at)
			passo = maxi(passo, maxi(sz.x, sz.y) + 1)
			blocos.append([sid, at, src])
	var cols := mini(8, maxi(1, blocos.size()))
	var linhas := (blocos.size() + cols - 1) / cols
	var n_t := ts.get_terrains_count(0) if ts.get_terrain_sets_count() > 0 else 0
	# o maior desenho de um bloco: o passo entre um bloco e outro, em pontos (no iso, as células correm na diagonal,
	# então o lugar de cada bloco é escolhido em pontos, e a célula é a que cai ali)
	var maior := Vector2(tam)
	for b in blocos:
		var reg0: Rect2i = b[2].get_tile_texture_region(b[1])
		maior = Vector2(maxf(maior.x, reg0.size.x), maxf(maior.y, reg0.size.y))
	var passo_px := maior + Vector2(tam)
	var vp := SubViewport.new()
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.canvas_item_default_texture_filter = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_FILTER_NEAREST
	root.add_child(vp)
	var fundo := ColorRect.new()
	fundo.color = FUNDO
	vp.add_child(fundo)
	var tudo := Node2D.new()
	vp.add_child(tudo)
	var camada := TileMapLayer.new()
	camada.tile_set = ts
	tudo.add_child(camada)
	var infos: Array = []
	var caixa := Rect2()
	for k in blocos.size():
		var b: Array = blocos[k]
		var src: TileSetAtlasSource = b[2]
		var at: Vector2i = b[1]
		var cel := camada.local_to_map(Vector2(k % cols, k / cols) * passo_px)
		camada.set_cell(cel, b[0], at)
		var d := src.get_tile_data(at, 0)
		var reg := src.get_tile_texture_region(at)
		var r := Rect2(camada.map_to_local(cel) - Vector2(reg.size) / 2 - Vector2(d.texture_origin), Vector2(reg.size))
		caixa = r if k == 0 else caixa.merge(r)
		infos.append({"nome": String(d.get_custom_data("nome")) if tem_nome else "%d,%d" % [at.x, at.y], "folha": src.texture.resource_path if src.texture else "", "regiao": [reg.position.x, reg.position.y, reg.size.x, reg.size.y], "rect": r})
	# cada terreno numa camada só dele, logo abaixo (com o espaço de um bloco para o nome e a legenda)
	var pinturas: Array = []
	var fundo_y := caixa.end.y + maior.y
	for t in n_t:
		var pc := TileMapLayer.new()
		pc.tile_set = ts
		tudo.add_child(pc)
		var celas: Array[Vector2i] = []
		for y in 4:
			for x in 5:
				celas.append(Vector2i(x, y))
		for y in 6:
			for x in 8:
				if x < 2 or x > 5 or y < 2 or y > 3:
					celas.append(Vector2i(6 + x, y))
		pc.set_cells_terrain_connect(celas, 0, t)
		var vazias := 0
		var cx := Rect2()
		var primeira := true
		for c in celas:
			if pc.get_cell_source_id(c) < 0:
				vazias += 1
				continue
			var s2 := ts.get_source(pc.get_cell_source_id(c)) as TileSetAtlasSource
			var a2 := pc.get_cell_atlas_coords(c)
			var reg2 := s2.get_tile_texture_region(a2)
			var r2 := Rect2(pc.map_to_local(c) - Vector2(reg2.size) / 2 - Vector2(s2.get_tile_data(a2, 0).texture_origin), Vector2(reg2.size))
			cx = r2 if primeira else cx.merge(r2)
			primeira = false
		pc.position = Vector2(caixa.position.x - cx.position.x, fundo_y - cx.position.y)
		var r3 := Rect2(cx.position + pc.position, cx.size)
		pinturas.append({"terreno": ts.get_terrain_name(0, t), "rect": r3, "vazias": vazias})
		caixa = caixa.merge(r3)
		fundo_y = r3.end.y + maior.y
	# tudo no meio da foto, com uma margem de meio bloco
	var m := maior / 2
	tudo.position = m - caixa.position
	vp.size = Vector2i((caixa.size + m * 2).ceil())
	fundo.size = Vector2(vp.size)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	vp.get_texture().get_image().save_png(saida.path_join("f_0.png"))
	for i in infos + pinturas:
		var r4: Rect2 = i["rect"]
		r4.position += tudo.position
		i["rect"] = [r4.position.x, r4.position.y, r4.size.x, r4.size.y]
		print("weasel-foto: " + JSON.stringify(i))
	print("weasel-foto: fim: %d blocos" % infos.size())
	quit(0)


# o que um AnimatedSprite2D mostra: a folha (o .tres), a animação, o quadro e se está espelhado
func _mostra(s: AnimatedSprite2D) -> Dictionary:
	return {"folha": s.sprite_frames.resource_path, "anim": String(s.animation), "quadro": s.frame, "flip": s.flip_h}


# onde o quadro começa no SubViewport, sem arredondar
func _origem(s: AnimatedSprite2D) -> Vector2:
	var tam := Vector2(s.sprite_frames.get_frame_texture(s.animation, s.frame).get_size())
	return s.global_position + s.offset - (tam / 2 if s.centered else Vector2.ZERO)


# o retângulo do quadro no SubViewport: a posição + offset − metade do tamanho (com centered); o flip_h espelha a
# imagem dentro do mesmo retângulo (medido no Godot 4.7.2)
func _retangulo(s: AnimatedSprite2D) -> Rect2i:
	var tam := Vector2(s.sprite_frames.get_frame_texture(s.animation, s.frame).get_size())
	var ofs := s.offset - (tam / 2 if s.centered else Vector2.ZERO)
	return Rect2i(Vector2i((s.global_position + ofs).round()), Vector2i(tam))
