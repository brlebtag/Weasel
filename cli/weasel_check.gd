# Weasel — conferência das cenas exportadas pelo Weasel (weasel cena.tscn --godot-check).
#
# Rode no projeto do Godot, sem janela:
#   godot --headless --path <projeto> -s res://<pasta>/weasel_check.gd
#   godot --headless --path <projeto> -s res://<pasta>/weasel_check.gd -- res://<pasta>/heroi.tscn
# Sem cena depois do --, confere todas as .tscn desta pasta que usam o ajudante do Weasel (weasel_anim.gd) e os
# TileSets do Weasel (.tres com a camada de dados "nome"). Depois do TileSet, nomes=a,b,c confere os nomes dos blocos
# contra os tile do .weasel (o Weasel passa a lista quando exporta e confere de uma vez).
#
# Para cada cena: ela carrega? cada pista de cada animação acha o nó e a propriedade dela? o Sprite tem as
# animações e os quadros que as pistas pedem, e o mostrar_quadro() para no quadro certo? cada adesivo
# (Adesivo_*) tem a mesma grade do Sprite e acompanha o Sprite (a animação, o quadro, o lado espelhado)?
# cada folha inteira (variant … sheet) tem a mesma grade, e o variante() troca a folha no mesmo quadro?
# Num TileSet: ele carrega? quantos blocos e com colisão? cada bloco tem nome, sem repetir? num TileMapLayer, cada
# bloco devolve o nome dele?
# Cada linha começa com "weasel-check:"; no fim, o total. Sai com código 1 quando acha um erro.
extends SceneTree

const MAX_LINHAS := 6

var erros := 0
var cena := ""
var nomes_tile: PackedStringArray = []


func _initialize() -> void:
	_rodar.call_deferred()


func _rodar() -> void:
	var cenas: Array[String] = []
	for a in OS.get_cmdline_user_args():
		# nomes=a,b,c: os nomes dos tile do .weasel, para conferir os do TileSet (o Weasel passa ao exportar)
		if a.begins_with("nomes="):
			nomes_tile = a.substr(6).split(",", false)
			continue
		cenas.append(a if a.begins_with("res://") else "res://" + a)
	if cenas.is_empty():
		var pasta: String = get_script().resource_path.get_base_dir()
		for f in DirAccess.get_files_at(pasta):
			var texto := FileAccess.get_file_as_string(pasta.path_join(f)) if f.ends_with(".tscn") or f.ends_with(".tres") else ""
			# as cenas do Weasel (com o ajudante) e os TileSets dele (com a camada de dados "nome")
			if (f.ends_with(".tscn") and texto.contains("weasel_anim.gd")) or (f.ends_with(".tres") and texto.contains("type=\"TileSet\"") and texto.contains("custom_data_layer_0/name = \"nome\"")):
				cenas.append(pasta.path_join(f))
	if cenas.is_empty():
		_diz("erro", "nenhuma cena do Weasel para conferir (uma .tscn com o weasel_anim.gd, ou um TileSet .tres)")
		erros += 1
	for c in cenas:
		if c.ends_with(".tres"):
			await _tileset(c)
		else:
			await _conferir(c)
	print("weasel-check: fim: %d arquivo%s, %s" % [cenas.size(), "" if cenas.size() == 1 else "s", "nenhum erro" if erros == 0 else "%d erro%s" % [erros, "" if erros == 1 else "s"]])
	quit(1 if erros > 0 else 0)


func _diz(tipo: String, texto: String) -> void:
	print("weasel-check: %s: %s: %s" % [tipo, cena, texto])


func _erro(texto: String) -> void:
	erros += 1
	_diz("erro", texto)


# Os erros de uma conferência: os primeiros MAX_LINHAS, e quantos mais
func _erros(lista: Array, assunto: String) -> void:
	for i in mini(lista.size(), MAX_LINHAS):
		_erro(lista[i])
	if lista.size() > MAX_LINHAS:
		_erro("e mais %d %s" % [lista.size() - MAX_LINHAS, assunto])


func _conferir(caminho: String) -> void:
	cena = caminho.get_file()
	if not ResourceLoader.exists(caminho):
		_erro("não achei a cena em %s" % caminho)
		return
	var pk := load(caminho) as PackedScene
	if pk == null:
		_erro("a cena não carrega (o Godot diz o motivo nas linhas de cima)")
		return
	var raiz := pk.instantiate()
	if raiz == null:
		_erro("a cena não abre (instantiate)")
		return
	root.add_child(raiz)
	await process_frame
	var ap: AnimationPlayer = null
	for no in raiz.find_children("*", "AnimationPlayer", true, false):
		if no.has_method("variante") and no.has_method("mostrar_quadro"):
			ap = no
			break
	if ap == null:
		_erro("não achei o AnimationPlayer com o ajudante do Weasel (weasel_anim.gd)")
		raiz.queue_free()
		return
	ap.stop()
	var base := ap.get_node_or_null(ap.root_node)
	var nomes: Array[StringName] = []
	for n in ap.get_animation_list():
		if n != &"RESET":
			nomes.append(n)
	_diz("ok", "carrega, com %d animaç%s" % [nomes.size(), "ão" if nomes.size() == 1 else "ões"])
	_pistas(ap, base, raiz)
	var sp := base.get_node_or_null("Sprite") as AnimatedSprite2D
	if sp != null and sp.sprite_frames != null:
		await _quadros(ap, sp, nomes)
		await _adesivos(ap, base, sp, nomes)
		await _folhas(ap, sp, nomes)
		_texturas(base, ap, sp)
	if ap.variante("weasel_check_nao_existe"):
		_erro("o variante() diz que uma variante que não existe está ligada")
	raiz.queue_free()
	await process_frame


# O TileSet (weasel celas.weasel -o celas.tres): carrega? quantos blocos, de que tamanho, quantos com colisão? cada
# bloco tem o nome (o dado "nome"), sem repetir, e os nomes batem com os tile do .weasel (quando o Weasel passa a
# lista)? Num TileMapLayer, cada bloco posto numa célula devolve o nome dele? (docs/planos/tileset-no-godot.md, item 1)
func _tileset(caminho: String) -> void:
	cena = caminho.get_file()
	if not ResourceLoader.exists(caminho):
		_erro("não achei o TileSet em %s" % caminho)
		return
	var ts := load(caminho) as TileSet
	if ts == null:
		_erro("não é um TileSet que carregue (o Godot diz o motivo nas linhas de cima)")
		return
	if ts.get_source_count() == 0 or not (ts.get_source(ts.get_source_id(0)) is TileSetAtlasSource):
		_erro("o TileSet não tem a folha dos blocos (um TileSetAtlasSource)")
		return
	var sid := ts.get_source_id(0)
	var src := ts.get_source(sid) as TileSetAtlasSource
	if src.texture == null:
		_erro("a folha dos blocos não tem a imagem (a textura não carregou)")
		return
	var tex_size := Vector2i(src.texture.get_width(), src.texture.get_height())
	var tem_nome := ts.get_custom_data_layer_by_name("nome") >= 0
	var blocos: Array = []
	var solidos := 0
	var sem_nome: Array = []
	var vistos := {}
	var repetidos: Array = []
	var terrenos := {}
	for i in src.get_tiles_count():
		var at := src.get_tile_id(i)
		var dado := src.get_tile_data(at, 0)
		var nome := String(dado.get_custom_data("nome")) if tem_nome else ""
		if dado.get_collision_polygons_count(0) > 0:
			solidos += 1
		if nome == "":
			sem_nome.append("o bloco na coluna %d, linha %d não tem nome" % [at.x, at.y])
		elif vistos.has(nome):
			repetidos.append("o nome %s se repete" % nome)
		vistos[nome] = true
		blocos.append([at, nome])
		# o terreno do bloco (tile … terrain=nome match=vizinhos): quantos blocos em cada um
		if dado.terrain_set >= 0 and dado.terrain >= 0:
			var tn := ts.get_terrain_name(dado.terrain_set, dado.terrain)
			terrenos[tn] = terrenos.get(tn, 0) + 1
	_diz("ok", "carrega: %d bloco%s de %dx%d, numa folha de %dx%d; %d com colisão" % [blocos.size(), "" if blocos.size() == 1 else "s", ts.tile_size.x, ts.tile_size.y, tex_size.x, tex_size.y, solidos])
	if not terrenos.is_empty():
		var partes: Array = []
		for tn in terrenos:
			partes.append("%s com %d bloco%s" % [tn, terrenos[tn], "" if terrenos[tn] == 1 else "s"])
		_diz("ok", "terreno%s: %s" % ["" if terrenos.size() == 1 else "s", ", ".join(partes)])
	if not tem_nome:
		_erro("o TileSet não tem a camada de dados \"nome\" (o jogo acha os blocos por ela)")
	_erros(sem_nome, "blocos sem nome")
	_erros(repetidos, "nomes repetidos")
	if not nomes_tile.is_empty():
		var faltam: Array = []
		var sobram: Array = []
		for n in nomes_tile:
			if not vistos.has(n):
				faltam.append("o tile %s do .weasel não está no TileSet" % n)
		for n in vistos.keys():
			if n != "" and not nomes_tile.has(n):
				sobram.append("o bloco %s do TileSet não é um tile do .weasel" % n)
		_erros(faltam, "tiles que faltam")
		_erros(sobram, "blocos a mais")
		if faltam.is_empty() and sobram.is_empty():
			_diz("ok", "os %d nomes batem com os tile do .weasel" % nomes_tile.size())
	# cada bloco numa célula de um TileMapLayer, e o nome lido de volta pela célula
	var camada := TileMapLayer.new()
	camada.tile_set = ts
	root.add_child(camada)
	var trocados: Array = []
	for i in blocos.size():
		camada.set_cell(Vector2i(i, 0), sid, blocos[i][0])
	for i in blocos.size():
		var d := camada.get_cell_tile_data(Vector2i(i, 0))
		var lido := String(d.get_custom_data("nome")) if d != null and tem_nome else ""
		if d == null:
			trocados.append("a célula %d ficou vazia (o bloco %s não entrou no TileMapLayer)" % [i, blocos[i][1]])
		elif lido != blocos[i][1]:
			trocados.append("a célula %d devolve o nome %s, e o bloco é %s" % [i, lido, blocos[i][1]])
	_erros(trocados, "células erradas")
	if trocados.is_empty():
		_diz("ok", "num TileMapLayer, cada um dos %d blocos devolve o nome dele" % blocos.size())
	camada.queue_free()
	await process_frame


# Cada pista acha o nó e a propriedade; cada RemoteTransform2D (o esqueleto) acha a peça
func _pistas(ap: AnimationPlayer, base: Node, raiz: Node) -> void:
	var ruins: Array = []
	var n_pistas := 0
	var props := {}
	for n in ap.get_animation_list():
		var a := ap.get_animation(n)
		for i in a.get_track_count():
			n_pistas += 1
			var p := a.track_get_path(i)
			var no := base.get_node_or_null(NodePath(p.get_concatenated_names()))
			if no == null:
				ruins.append("%s: a pista %s não acha o nó" % [n, p])
				continue
			if p.get_subname_count() == 0:
				continue
			var prop := String(p.get_subname(0))
			var classe := no.get_class() + str(no.get_script())
			if not props.has(classe):
				var nomes := {}
				for d in no.get_property_list():
					nomes[d.name] = true
				props[classe] = nomes
			if not props[classe].has(prop):
				ruins.append("%s: a pista %s pede a propriedade %s, que o %s não tem" % [n, p, prop, no.get_class()])
	for rt in raiz.find_children("*", "RemoteTransform2D", true, false):
		if not rt.remote_path.is_empty() and rt.get_node_or_null(rt.remote_path) == null:
			ruins.append("o %s aponta para %s, que não existe" % [raiz.get_path_to(rt), rt.remote_path])
	if ruins.is_empty():
		_diz("ok", "as %d pistas acham o nó e a propriedade" % n_pistas)
	_erros(ruins, "pistas")


# O valor de uma pista discreta no tempo t (a chave de antes)
func _valor(a: Animation, faixa: String, t: float) -> Variant:
	var i := a.find_track(NodePath(faixa), Animation.TYPE_VALUE)
	if i < 0:
		return null
	var k := a.track_find_key(i, t)
	return a.track_get_key_value(i, k) if k >= 0 else null


# O Sprite: as animações e os quadros que as pistas pedem existem na folha, e o mostrar_quadro() para no
# quadro que a pista diz (no meio de cada quadro)
func _quadros(ap: AnimationPlayer, sp: AnimatedSprite2D, nomes: Array[StringName]) -> void:
	var ruins: Array = []
	var n_quadros := 0
	for n in nomes:
		var a := ap.get_animation(n)
		if a.find_track(^"Sprite:animation", Animation.TYPE_VALUE) < 0:
			continue
		var q: int = ap.quadros(n)
		var pede := {}
		for f in q:
			var t: float = (f + 0.5) / ap.fps(n)
			var an = _valor(a, "Sprite:animation", t)
			var fr = _valor(a, "Sprite:frame", t)
			if an == null or fr == null:
				continue
			if not sp.sprite_frames.has_animation(an):
				ruins.append("%s, quadro %d: o Sprite pede a animação %s, que a folha não tem" % [n, f, an])
			elif int(fr) >= sp.sprite_frames.get_frame_count(an):
				ruins.append("%s, quadro %d: o Sprite pede o quadro %d de %s, que tem %d" % [n, f, fr, an, sp.sprite_frames.get_frame_count(an)])
			else:
				pede[f] = [StringName(an), int(fr)]
		n_quadros += pede.size()
		# para a frente e depois de trás para a frente: voltar a um quadro anterior também tem de dar certo
		var ordem: Array = range(q) + range(q - 1, -1, -1)
		for i in ordem.size():
			var f: int = ordem[i]
			if not pede.has(f):
				continue
			ap.mostrar_quadro(n, f)
			if sp.animation != pede[f][0] or sp.frame != pede[f][1]:
				ruins.append("%s, quadro %d%s: o mostrar_quadro() deixou o Sprite em %s %d, e a pista diz %s %d" % [n, f, " (voltando)" if i >= q else "", sp.animation, sp.frame, pede[f][0], pede[f][1]])
				break
	await process_frame
	if ruins.is_empty():
		_diz("ok", "o Sprite: %d quadros, todos na folha, e o mostrar_quadro() para em cada um, indo e voltando" % n_quadros)
	_erros(ruins, "quadros")


# A grade de uma folha: para cada animação, quantos quadros e o tamanho do primeiro
func _grade(sf: SpriteFrames) -> Dictionary:
	var g := {}
	for an in sf.get_animation_names():
		var tx := sf.get_frame_texture(an, 0) if sf.get_frame_count(an) > 0 else null
		g[String(an)] = [sf.get_frame_count(an), tx.get_size() if tx else Vector2.ZERO]
	return g


func _compara_grade(qual: String, sf: SpriteFrames, base: Dictionary) -> Array:
	var ruins: Array = []
	var outra := _grade(sf)
	for an in base:
		if not outra.has(an):
			ruins.append("%s: falta a animação %s" % [qual, an])
		elif outra[an][0] != base[an][0]:
			ruins.append("%s: %s tem %d quadros, e no Sprite %d" % [qual, an, outra[an][0], base[an][0]])
		elif outra[an][1] != base[an][1]:
			ruins.append("%s: o quadro de %s mede %s, e no Sprite %s" % [qual, an, outra[an][1], base[an][1]])
	return ruins


# Os adesivos: a mesma grade, e o mesmo estado do Sprite em todos os quadros (também no lado espelhado)
func _adesivos(ap: AnimationPlayer, base: Node, sp: AnimatedSprite2D, nomes: Array[StringName]) -> void:
	var lista: Array = []
	for no in base.get_children():
		if no is AnimatedSprite2D and String(no.name).begins_with("Adesivo_"):
			lista.append(no)
	if lista.is_empty():
		return
	var g := _grade(sp.sprite_frames)
	var ruins: Array = []
	for ad in lista:
		if ad.sprite_frames == null:
			ruins.append("%s: sem SpriteFrames" % ad.name)
			continue
		ruins.append_array(_compara_grade(String(ad.name), ad.sprite_frames, g))
	var quadros := 0
	for n in nomes:
		for f in ap.quadros(n):
			ap.mostrar_quadro(n, f)
			quadros += 1
			for ad in lista:
				var dif: Array = []
				for prop in ["animation", "frame", "flip_h", "flip_v", "offset", "position", "scale", "centered"]:
					if ad.get(prop) != sp.get(prop):
						dif.append("%s %s, no Sprite %s" % [prop, ad.get(prop), sp.get(prop)])
				if not dif.is_empty():
					ruins.append("%s, quadro %d: o %s não acompanha o Sprite (%s)" % [n, f, ad.name, ", ".join(dif)])
	for ad in lista:
		var nome := String(ad.name).trim_prefix("Adesivo_")
		var liga: bool = ap.variante(nome, true)
		if not liga or not ad.visible:
			ruins.append("o variante(\"%s\", true) não mostra o %s" % [nome, ad.name])
		ap.variante(nome, false)
		if ad.visible:
			ruins.append("o variante(\"%s\", false) não esconde o %s" % [nome, ad.name])
	await process_frame
	if ruins.is_empty():
		_diz("ok", "%d adesivo%s (%s): a mesma grade do Sprite, e acompanham o Sprite nos %d quadros" % [lista.size(), "" if lista.size() == 1 else "s", ", ".join(lista.map(func(x): return String(x.name))), quadros])
	_erros(ruins, "diferenças nos adesivos")


# As folhas inteiras (variant … sheet): a mesma grade, e o variante() troca a folha no mesmo quadro
# As texturas que a cena carrega (a folha do Sprite, os adesivos, as folhas inteiras e os normal maps): quantas, a
# maior e a memória de vídeo sem compressão (4 bytes por ponto). Uma com mais de 4096 pontos de lado vira aviso: muitos
# celulares não abrem (docs/planos/chefe-grande.md, item 2)
func _texturas(base: Node, ap: AnimationPlayer, sp: AnimatedSprite2D) -> void:
	var vistas := {}
	var recortados := 0
	var folhas: Array = [sp.sprite_frames]
	for no in base.get_children():
		if no is AnimatedSprite2D and no != sp and no.sprite_frames != null:
			folhas.append(no.sprite_frames)
	for f in ap.get_meta("folhas", {}).values():
		if f != null:
			folhas.append(f)
	for sf in folhas:
		for an in sf.get_animation_names():
			for i in sf.get_frame_count(an):
				var tx = sf.get_frame_texture(an, i)
				# a folha apertada (godot pack=tight): o pedaço com o margin em volta
				if tx is AtlasTexture and tx.margin != Rect2():
					recortados += 1
				var at = tx.atlas if tx is AtlasTexture else tx
				var lista: Array = [at.diffuse_texture, at.normal_texture] if at is CanvasTexture else [at]
				for t in lista:
					if t != null:
						vistas[t.get_rid()] = t
	var bytes := 0
	var maior := Vector2i.ZERO
	for t in vistas.values():
		bytes += t.get_width() * t.get_height() * 4
		if t.get_width() * t.get_height() > maior.x * maior.y:
			maior = Vector2i(t.get_width(), t.get_height())
	_diz("ok", "%d textura%s, a maior de %dx%d, %d MB na memória de vídeo sem compressão%s" % [vistas.size(), "" if vistas.size() == 1 else "s", maior.x, maior.y, int(round(bytes / 1048576.0)), ", com os quadros recortados (pack=tight)" if recortados else ""])
	for t in vistas.values():
		if maxi(t.get_width(), t.get_height()) > 4096:
			_diz("aviso", "uma textura passa de 4096 pontos de lado (%dx%d): muitos celulares não abrem; exporte com um -s menor, ou com pack=tight na linha godot" % [t.get_width(), t.get_height()])
			break


func _folhas(ap: AnimationPlayer, sp: AnimatedSprite2D, nomes: Array[StringName]) -> void:
	var folhas: Dictionary = ap.get_meta("folhas", {})
	if folhas.is_empty():
		return
	var base_sf: SpriteFrames = ap.get_meta("folha_base", null)
	var ruins: Array = []
	if base_sf == null or base_sf != sp.sprite_frames:
		ruins.append("o metadata/folha_base não é a folha do Sprite")
	var g := _grade(sp.sprite_frames)
	for nome in folhas:
		var sf: SpriteFrames = folhas[nome]
		if sf == null:
			ruins.append("a folha de %s não carrega" % nome)
			continue
		ruins.append_array(_compara_grade("a folha de " + nome, sf, g))
		if not nomes.is_empty():
			var n: StringName = nomes[0]
			ap.mostrar_quadro(n, ap.quadros(n) - 1)
			var antes := sp.frame
			if not ap.variante(nome, true) or sp.sprite_frames != sf:
				ruins.append("o variante(\"%s\", true) não troca a folha do Sprite" % nome)
			elif sp.frame != antes:
				ruins.append("o variante(\"%s\", true) mudou o quadro: %d → %d" % [nome, antes, sp.frame])
			ap.variante(nome, false)
			if sp.sprite_frames != base_sf:
				ruins.append("o variante(\"%s\", false) não volta para a folha da base" % nome)
	await process_frame
	if ruins.is_empty():
		_diz("ok", "%d folha%s inteira%s (%s): a mesma grade, e o variante() troca no mesmo quadro" % [folhas.size(), "" if folhas.size() == 1 else "s", "" if folhas.size() == 1 else "s", ", ".join(folhas.keys())])
	_erros(ruins, "diferenças nas folhas")
