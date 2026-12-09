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
