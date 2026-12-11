extends Node3D

# MF native 3D foundation. Coordinates are a scaled representation of the
# established city plan; detailed parcel/building data will be connected later.
const CITY_W := 260.0
const CITY_D := 320.0
const ROAD_X := [63.0, 96.2, 129.4, 162.6, 195.8]
const ROAD_Z := [74.0, 117.0, 160.0, 203.0, 246.0]

var camera: Camera3D
var camera_target := Vector3(130.0, 0.0, 160.0)
var camera_distance := 390.0
var drag_last := Vector2.ZERO
var dragging := false
var touch_points: Dictionary = {}
var pinch_start_distance := 0.0
var pinch_start_zoom := 390.0

func _ready() -> void:
	_build_environment()
	_build_ocean_and_land()
	_build_roads()
	_build_test_district()
	_build_camera()
	_build_lighting()

func _build_environment() -> void:
	var world_env := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.035, 0.105, 0.14)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.72, 0.79, 0.82)
	env.ambient_light_energy = 0.72
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.glow_intensity = 0.28
	world_env.environment = env
	add_child(world_env)

func _material(color: Color, roughness := 0.82, metallic := 0.0) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = roughness
	mat.metallic = metallic
	return mat

func _box(parent: Node3D, label: String, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mesh_node := MeshInstance3D.new()
	mesh_node.name = label
	var mesh := BoxMesh.new()
	mesh.size = size
	mesh_node.mesh = mesh
	mesh_node.position = pos
	mesh_node.material_override = mat
	parent.add_child(mesh_node)
	return mesh_node

func _plane(parent: Node3D, label: String, size: Vector2, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mesh_node := MeshInstance3D.new()
	mesh_node.name = label
	var mesh := PlaneMesh.new()
	mesh.size = size
	mesh_node.mesh = mesh
	mesh_node.position = pos
	mesh_node.material_override = mat
	parent.add_child(mesh_node)
	return mesh_node

func _build_ocean_and_land() -> void:
	var ocean_mat := _material(Color(0.025, 0.19, 0.25), 0.24, 0.22)
	var land_mat := _material(Color(0.31, 0.40, 0.27), 0.96)
	_plane(self, "Deep_Ocean", Vector2(1100, 1100), Vector3(130, -2.2, 160), ocean_mat)
	_plane(self, "City_Island", Vector2(CITY_W, CITY_D), Vector3(130, -0.8, 160), land_mat)

	# Coastal sand rim: simple modular strips, ready to be replaced with a
	# sculpted shoreline mesh in the environment-art stage.
	var sand := _material(Color(0.72, 0.63, 0.43), 0.95)
	_box(self, "North_Shore", Vector3(CITY_W, 0.8, 5.0), Vector3(130, -0.35, 0), sand)
	_box(self, "South_Shore", Vector3(CITY_W, 0.8, 5.0), Vector3(130, -0.35, CITY_D), sand)
	_box(self, "West_Shore", Vector3(5.0, 0.8, CITY_D), Vector3(0, -0.35, 160), sand)
	_box(self, "East_Shore", Vector3(5.0, 0.8, CITY_D), Vector3(CITY_W, -0.35, 160), sand)

func _build_roads() -> void:
	var road_mat := _material(Color(0.105, 0.12, 0.12), 0.98)
	var curb_mat := _material(Color(0.48, 0.49, 0.43), 0.9)
	for z in ROAD_Z:
		_box(self, "Road_Horizontal", Vector3(CITY_W, 0.22, 4.0), Vector3(CITY_W * 0.5, -0.55, z / 10.0), road_mat)
		_box(self, "Curb_Horizontal", Vector3(CITY_W, 0.12, 0.45), Vector3(CITY_W * 0.5, -0.40, z / 10.0 - 2.15), curb_mat)
	for x in ROAD_X:
		_box(self, "Road_Vertical", Vector3(3.6, 0.22, CITY_D), Vector3(x / 10.0, -0.54, CITY_D * 0.5), road_mat)
		_box(self, "Curb_Vertical", Vector3(0.42, 0.12, CITY_D), Vector3(x / 10.0 - 2.0, -0.39, CITY_D * 0.5), curb_mat)

func _build_test_district() -> void:
	var park_mat := _material(Color(0.20, 0.39, 0.19), 0.95)
	var concrete := _material(Color(0.53, 0.55, 0.49), 0.9)
	var facade := _material(Color(0.69, 0.66, 0.57), 0.78)
	var roof := _material(Color(0.23, 0.27, 0.27), 0.86)
	var glass := _material(Color(0.08, 0.28, 0.37), 0.2, 0.35)

	# A small park and a single deliberately detailed 3D building are the
	# first native-Mesh quality benchmark for the Android renderer.
	_box(self, "Park_Ground", Vector3(20, 0.18, 18), Vector3(48, -0.37, 95), park_mat)
	for i in range(6):
		var x := 41.0 + float(i % 3) * 6.0
		var z := 90.0 + float(i / 3) * 8.0
		_make_tree(Vector3(x, -0.1, z), i)

	var building := Node3D.new()
	building.name = "Mesh_Building_Prototype"
	building.position = Vector3(112, 0, 112)
	add_child(building)
	_box(building, "Foundation", Vector3(19, 1.0, 16), Vector3(0, 0.1, 0), concrete)
	_box(building, "Main_Facade", Vector3(15, 18, 12), Vector3(0, 9.5, 0), facade)
	_box(building, "Roof_Cap", Vector3(16.2, 1.0, 13.2), Vector3(0, 19.0, 0), roof)
	_box(building, "Entrance_Canopy", Vector3(5.5, 0.55, 2.8), Vector3(0, 3.0, -7.1), roof)

	# Repeated inset-style window panels on the visible front and side faces.
	for floor in range(4):
		for column in range(3):
			var wx := -4.8 + float(column) * 4.8
			var wy := 5.0 + float(floor) * 4.0
			_box(building, "Front_Window", Vector3(2.5, 2.2, 0.18), Vector3(wx, wy, -6.08), glass)
		for column in range(2):
			var wz := -3.0 + float(column) * 6.0
			var wy_side := 5.0 + float(floor) * 4.0
			_box(building, "Side_Window", Vector3(0.18, 2.2, 2.5), Vector3(7.58, wy_side, wz), glass)

	# Low-rise neighbors establish scale without pretending the whole city
	# has been converted yet.
	_make_simple_building(Vector3(77, 0, 112), Vector3(12, 8, 11), Color(0.72, 0.52, 0.36))
	_make_simple_building(Vector3(145, 0, 112), Vector3(13, 11, 12), Color(0.57, 0.66, 0.66))
	_make_simple_building(Vector3(112, 0, 75), Vector3(14, 7, 12), Color(0.76, 0.72, 0.59))

func _make_simple_building(pos: Vector3, dimensions: Vector3, color: Color) -> void:
	var node := Node3D.new()
	node.name = "3D_Blockout_Building"
	node.position = pos
	add_child(node)
	_box(node, "Building_Mesh", dimensions, Vector3(0, dimensions.y * 0.5, 0), _material(color))
	_box(node, "Roof_Mesh", Vector3(dimensions.x + 0.8, 0.65, dimensions.z + 0.8), Vector3(0, dimensions.y + 0.3, 0), _material(Color(0.25, 0.28, 0.27)))

func _make_tree(pos: Vector3, index: int) -> void:
	var tree := Node3D.new()
	tree.name = "Park_Tree_%02d" % index
	tree.position = pos
	add_child(tree)
	var trunk_mesh := CylinderMesh.new()
	trunk_mesh.top_radius = 0.22
	trunk_mesh.bottom_radius = 0.34
	trunk_mesh.height = 2.6
	var trunk := MeshInstance3D.new()
	trunk.mesh = trunk_mesh
	trunk.position.y = 1.3
	trunk.material_override = _material(Color(0.28, 0.18, 0.10))
	tree.add_child(trunk)
	var crown_mesh := SphereMesh.new()
	crown_mesh.radius = 1.8
	crown_mesh.height = 3.6
	var crown := MeshInstance3D.new()
	crown.mesh = crown_mesh
	crown.position.y = 3.2
	crown.material_override = _material(Color(0.13 + float(index % 3) * 0.025, 0.31, 0.15))
	tree.add_child(crown)

func _build_lighting() -> void:
	var sun := DirectionalLight3D.new()
	sun.name = "Warm_Sun"
	sun.rotation_degrees = Vector3(-48, -32, 0)
	sun.light_color = Color(1.0, 0.88, 0.72)
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 450.0
	add_child(sun)

func _build_camera() -> void:
	camera = Camera3D.new()
	camera.name = "City_Camera"
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = camera_distance
	camera.position = camera_target + Vector3(265, 270, 310)
	camera.look_at(camera_target)
	add_child(camera)
	camera.current = true

func _update_camera() -> void:
	if not is_instance_valid(camera):
		return
	camera.size = camera_distance
	var offset := Vector3(0.82, 0.92, 1.0).normalized() * camera_distance * 0.88
	camera.position = camera_target + offset
	camera.look_at(camera_target, Vector3.UP)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and event.pressed:
			camera_distance = clampf(camera_distance * 0.9, 150.0, 720.0)
			_update_camera()
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN and event.pressed:
			camera_distance = clampf(camera_distance * 1.1, 150.0, 720.0)
			_update_camera()
		elif event.button_index == MOUSE_BUTTON_LEFT:
			dragging = event.pressed
			drag_last = event.position
	elif event is InputEventMouseMotion and dragging:
		_pan_camera(event.position - drag_last)
		drag_last = event.position
	elif event is InputEventScreenTouch:
		if event.pressed:
			touch_points[event.index] = event.position
			if touch_points.size() == 2:
				var pts: Array = touch_points.values()
				pinch_start_distance = pts[0].distance_to(pts[1])
				pinch_start_zoom = camera_distance
		else:
			touch_points.erase(event.index)
	elif event is InputEventScreenDrag:
		if touch_points.has(event.index):
			var previous: Vector2 = touch_points[event.index]
			touch_points[event.index] = event.position
			if touch_points.size() == 1:
				_pan_camera(event.position - previous)
			elif touch_points.size() == 2 and pinch_start_distance > 0.0:
				var pts: Array = touch_points.values()
				var distance: float = pts[0].distance_to(pts[1])
				camera_distance = clampf(pinch_start_zoom * pinch_start_distance / maxf(distance, 1.0), 150.0, 720.0)
				_update_camera()

func _pan_camera(delta: Vector2) -> void:
	var scale := camera_distance / 900.0
	camera_target.x = clampf(camera_target.x - delta.x * scale, 0.0, CITY_W)
	camera_target.z = clampf(camera_target.z - delta.y * scale, 0.0, CITY_D)
	_update_camera()
