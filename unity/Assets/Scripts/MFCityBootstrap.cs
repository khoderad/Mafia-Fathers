using System;
using UnityEngine;

public sealed class MFCityBootstrap : MonoBehaviour
{
    private const float CityWidth = 260f;
    private const float CityDepth = 320f;
    private readonly float[] roadX = { 63f, 96.2f, 129.4f, 162.6f, 195.8f };
    private readonly float[] roadZ = { 74f, 117f, 160f, 203f, 246f };
    private Camera cityCamera;
    private Vector2 previousPointer;
    private bool dragging;
    private float zoom = 210f;
    private Vector3 cameraTarget = new Vector3(130f, 0f, 160f);

    private void Start()
    {
        // Bring up a visible camera and lighting before any procedural generation.
        // A failure in a district must never leave the player with an empty black screen.
        Screen.orientation = ScreenOrientation.LandscapeLeft;
        Application.targetFrameRate = 30;
        BuildCamera();
        BuildLighting();

        try
        {
            MFPerformanceProfile.Apply();
            BuildWorld();

            var environment = new GameObject("MF_Environment_Polish");
            environment.AddComponent<MFEnvironmentPolish>().Apply();

            // Optimizer is intentionally deferred until runtime validation confirms
            // that it does not disable or strip the active camera/renderers.
            Debug.Log("MF: City world generation completed successfully.");
        }
        catch (Exception ex)
        {
            Debug.LogError("MF: City generation failed; creating emergency visible scene. " + ex);
            BuildEmergencyWorld();
        }

        if (cityCamera == null || !cityCamera.enabled)
        {
            Debug.LogError("MF: Main camera was missing or disabled; restoring it.");
            BuildCamera();
        }
    }

    private void BuildEmergencyWorld()
    {
        var ground = MakeMaterial(new Color(0.24f, 0.34f, 0.27f));
        var road = MakeMaterial(new Color(0.12f, 0.14f, 0.15f));
        var building = MakeMaterial(new Color(0.72f, 0.62f, 0.48f));
        GroundPlane("MF_Emergency_Ground", new Vector3(130f, -1f, 160f), new Vector2(260f, 320f), ground);
        Box("MF_Emergency_Road", new Vector3(130f, -0.3f, 160f), new Vector3(260f, 0.5f, 12f), road);
        Box("MF_Emergency_Building_A", new Vector3(95f, 9f, 130f), new Vector3(24f, 18f, 22f), building);
        Box("MF_Emergency_Building_B", new Vector3(160f, 13f, 190f), new Vector3(28f, 26f, 24f), building);
        Debug.Log("MF: Emergency scene created; camera remains active.");
    }

    private Material MakeMaterial(Color color, float metallic = 0f, float smoothness = 0.25f)
    {
        return MFMaterialPalette.Get(color, metallic, smoothness);
    }

    private GameObject Box(string objectName, Vector3 position, Vector3 size, Material material, Transform parent = null)
    {
        var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
        go.name = objectName;
        go.transform.SetParent(parent, false);
        go.transform.localPosition = position;
        go.transform.localScale = size;
        var renderer = go.GetComponent<Renderer>();
        renderer.sharedMaterial = material;
        var collider = go.GetComponent<Collider>();
        if (collider != null) Destroy(collider);
        return go;
    }

    private GameObject GroundPlane(string objectName, Vector3 position, Vector2 size, Material material)
    {
        var go = GameObject.CreatePrimitive(PrimitiveType.Plane);
        go.name = objectName;
        go.transform.position = position;
        go.transform.localScale = new Vector3(size.x / 10f, 1f, size.y / 10f);
        go.GetComponent<Renderer>().sharedMaterial = material;
        var collider = go.GetComponent<Collider>();
        if (collider != null) Destroy(collider);
        return go;
    }

    private void BuildWorld()
    {
        var ocean = MakeMaterial(new Color(0.025f, 0.18f, 0.24f), 0.28f, 0.72f);
        var land = MakeMaterial(new Color(0.32f, 0.42f, 0.28f));
        var sand = MakeMaterial(new Color(0.73f, 0.64f, 0.45f));
        var asphalt = MakeMaterial(new Color(0.105f, 0.12f, 0.12f));
        var curb = MakeMaterial(new Color(0.48f, 0.49f, 0.43f));

        GroundPlane("Deep_Ocean", new Vector3(130f, -2.2f, 160f), new Vector2(1100f, 1100f), ocean);
        GroundPlane("City_Island", new Vector3(130f, -0.8f, 160f), new Vector2(CityWidth, CityDepth), land);
        Box("North_Shore", new Vector3(130f, -0.15f, 0f), new Vector3(CityWidth, 0.8f, 5f), sand);
        Box("South_Shore", new Vector3(130f, -0.15f, CityDepth), new Vector3(CityWidth, 0.8f, 5f), sand);
        Box("West_Shore", new Vector3(0f, -0.15f, 160f), new Vector3(5f, 0.8f, CityDepth), sand);
        Box("East_Shore", new Vector3(CityWidth, -0.15f, 160f), new Vector3(5f, 0.8f, CityDepth), sand);

        foreach (float z in roadZ)
        {
            Box("Road_Horizontal", new Vector3(130f, -0.91f, z), new Vector3(CityWidth, 0.22f, 4f), asphalt);
            Box("Curb_Horizontal", new Vector3(130f, -0.74f, z - 2.15f), new Vector3(CityWidth, 0.12f, 0.45f), curb);
        }
        foreach (float x in roadX)
        {
            Box("Road_Vertical", new Vector3(x, -0.91f, 160f), new Vector3(3.6f, 0.22f, CityDepth), asphalt);
            Box("Curb_Vertical", new Vector3(x - 2f, -0.74f, 160f), new Vector3(0.42f, 0.12f, CityDepth), curb);
        }

        BuildPark(new Vector3(48f, -0.7f, 95f));
        var buildingShowcase = new GameObject("MF_Building_Showcase");
        buildingShowcase.transform.position = new Vector3(50f, -0.8f, 270f);
        buildingShowcase.AddComponent<MFBuildingKitPreview>().Generate();

        var residentialDistrict = new GameObject("MF_Residential_District");
        residentialDistrict.transform.position = new Vector3(25f, -0.8f, 181f);
        residentialDistrict.AddComponent<MFResidentialDistrict>().Generate();

        var industrialLandmark = new GameObject("MF_Industrial_Workshop_Landmark");
        industrialLandmark.transform.position = new Vector3(130f, -0.8f, 280f);
        industrialLandmark.AddComponent<MFIndustrialWorkshop>().Generate();
        BuildPrototypeBuilding(new Vector3(112f, -0.8f, 112f));
        BuildSimpleBuilding(new Vector3(77f, -0.8f, 112f), new Vector3(12f, 8f, 11f), new Color(0.72f, 0.52f, 0.36f));
        BuildSimpleBuilding(new Vector3(145f, -0.8f, 112f), new Vector3(13f, 11f, 12f), new Color(0.57f, 0.66f, 0.66f));
        BuildSimpleBuilding(new Vector3(112f, -0.8f, 75f), new Vector3(14f, 7f, 12f), new Color(0.76f, 0.72f, 0.59f));

        // Stage 17: commercial district, placed in the open eastern blocks.
        var commercial = new GameObject("MF_Commercial_District");
        commercial.transform.position = new Vector3(190f, -0.8f, 58f);
        commercial.AddComponent<MFCommercialDistrict>().Generate();

        // Stages 18-20: civic, healthcare and leisure landmarks.
        var civic = new GameObject("MF_Civic_And_Leisure_District");
        civic.transform.position = new Vector3(188f, -0.8f, 160f);
        civic.AddComponent<MFCivicDistrict>().Generate();

        // Stage 21: street furniture and public-realm details.
        var streetDetails = new GameObject("MF_Street_Details");
        streetDetails.transform.position = new Vector3(0f, -0.8f, 0f);
        streetDetails.AddComponent<MFStreetDetails>().Generate();

        // Stage 22: recognizable skyline towers.
        var skyline = new GameObject("MF_Skyline_Landmarks");
        skyline.transform.position = new Vector3(224f, -0.8f, 257f);
        skyline.AddComponent<MFLandmarkTowers>().Generate();

        // Stage 23: decorative traffic props only; no pedestrians.
        var traffic = new GameObject("MF_City_Traffic");
        traffic.transform.position = new Vector3(0f, -0.8f, 0f);
        traffic.AddComponent<MFCityTraffic>().Generate();

        // Stage 24: additional trees, shrubs and planted medians.
        var greenery = new GameObject("MF_Greenery_Upgrade");
        greenery.transform.position = new Vector3(0f, -0.8f, 0f);
        greenery.AddComponent<MFGreeneryUpgrade>().Generate();
    }

    private void BuildPrototypeBuilding(Vector3 origin)
    {
        var root = new GameObject("Mesh_Building_Prototype").transform;
        root.position = origin;
        var concrete = MakeMaterial(new Color(0.52f, 0.54f, 0.49f));
        var facade = MakeMaterial(new Color(0.72f, 0.68f, 0.59f));
        var roof = MakeMaterial(new Color(0.22f, 0.26f, 0.27f));
        var glass = MakeMaterial(new Color(0.055f, 0.25f, 0.34f), 0.42f, 0.82f);
        Box("Foundation_Mesh", new Vector3(0f, 0.5f, 0f), new Vector3(19f, 1f, 16f), concrete, root);
        Box("Facade_Mesh", new Vector3(0f, 9.5f, 0f), new Vector3(15f, 18f, 12f), facade, root);
        Box("Roof_Mesh", new Vector3(0f, 19f, 0f), new Vector3(16.2f, 1f, 13.2f), roof, root);
        Box("Entrance_Canopy", new Vector3(0f, 3f, -7.1f), new Vector3(5.5f, 0.55f, 2.8f), roof, root);

        for (int floor = 0; floor < 4; floor++)
        {
            for (int column = 0; column < 3; column++)
            {
                float x = -4.8f + column * 4.8f;
                float y = 5f + floor * 4f;
                Box("Front_Window", new Vector3(x, y, -6.08f), new Vector3(2.5f, 2.2f, 0.18f), glass, root);
            }
            for (int column = 0; column < 2; column++)
            {
                float z = -3f + column * 6f;
                float y = 5f + floor * 4f;
                Box("Side_Window", new Vector3(7.58f, y, z), new Vector3(0.18f, 2.2f, 2.5f), glass, root);
            }
        }
    }

    private void BuildSimpleBuilding(Vector3 origin, Vector3 size, Color color)
    {
        var root = new GameObject("3D_Blockout_Building").transform;
        root.position = origin;
        Box("Building_Mesh", new Vector3(0f, size.y * 0.5f, 0f), size, MakeMaterial(color), root);
        Box("Roof_Mesh", new Vector3(0f, size.y + 0.3f, 0f), new Vector3(size.x + 0.8f, 0.65f, size.z + 0.8f), MakeMaterial(new Color(0.24f, 0.28f, 0.27f)), root);
    }

    private void BuildPark(Vector3 origin)
    {
        var root = new GameObject("3D_Park_Prototype").transform;
        root.position = origin;
        Box("Park_Ground", Vector3.zero, new Vector3(20f, 0.18f, 18f), MakeMaterial(new Color(0.19f, 0.38f, 0.18f)), root);
        for (int i = 0; i < 6; i++)
        {
            float x = -7f + (i % 3) * 7f;
            float z = -4f + (i / 3) * 8f;
            var tree = new GameObject("Park_Tree").transform;
            tree.SetParent(root, false);
            tree.localPosition = new Vector3(x, 0f, z);
            var trunk = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            trunk.name = "Tree_Trunk";
            trunk.transform.SetParent(tree, false);
            trunk.transform.localPosition = new Vector3(0f, 1.3f, 0f);
            trunk.transform.localScale = new Vector3(0.55f, 1.3f, 0.55f);
            trunk.GetComponent<Renderer>().sharedMaterial = MakeMaterial(new Color(0.28f, 0.18f, 0.1f));
            Destroy(trunk.GetComponent<Collider>());
            var crown = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            crown.name = "Tree_Crown";
            crown.transform.SetParent(tree, false);
            crown.transform.localPosition = new Vector3(0f, 3.2f, 0f);
            crown.transform.localScale = new Vector3(3.6f, 3.6f, 3.6f);
            crown.GetComponent<Renderer>().sharedMaterial = MakeMaterial(new Color(0.13f + (i % 3) * 0.025f, 0.31f, 0.15f));
            Destroy(crown.GetComponent<Collider>());
        }
    }

    private void BuildLighting()
    {
        var sunObject = new GameObject("Warm_Sun");
        var sun = sunObject.AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.color = new Color(1f, 0.88f, 0.72f);
        sun.intensity = 1.35f;
        sun.shadows = LightShadows.Soft;
        sunObject.transform.rotation = Quaternion.Euler(48f, -32f, 0f);
        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
        RenderSettings.ambientLight = new Color(0.52f, 0.58f, 0.62f);
    }

    private void BuildCamera()
    {
        var cameraObject = new GameObject("MF_City_Camera");
        cityCamera = cameraObject.AddComponent<Camera>();
        cityCamera.orthographic = true;
        cityCamera.orthographicSize = zoom;
        cityCamera.backgroundColor = new Color(0.035f, 0.105f, 0.14f);
        cityCamera.clearFlags = CameraClearFlags.SolidColor;
        var renderTools = cameraObject.AddComponent<MFRenderTools>();
        renderTools.Configure(cityCamera);
        UpdateCamera();
    }

    private void UpdateCamera()
    {
        if (cityCamera == null) return;
        cityCamera.orthographicSize = zoom;
        Vector3 offset = new Vector3(0.82f, 0.92f, 1f).normalized * zoom * 1.22f;
        cityCamera.transform.position = cameraTarget + offset;
        cityCamera.transform.LookAt(cameraTarget, Vector3.up);
    }

    private void Update()
    {
        if (Input.touchCount == 1)
        {
            Touch touch = Input.GetTouch(0);
            if (touch.phase == TouchPhase.Moved) Pan(touch.deltaPosition);
        }
        else if (Input.touchCount >= 2)
        {
            Touch a = Input.GetTouch(0);
            Touch b = Input.GetTouch(1);
            Vector2 previousA = a.position - a.deltaPosition;
            Vector2 previousB = b.position - b.deltaPosition;
            float previousDistance = Vector2.Distance(previousA, previousB);
            float currentDistance = Vector2.Distance(a.position, b.position);
            zoom = Mathf.Clamp(zoom * previousDistance / Mathf.Max(currentDistance, 1f), 110f, 360f);
            UpdateCamera();
        }
        else
        {
            if (Input.GetMouseButtonDown(0))
            {
                dragging = true;
                previousPointer = Input.mousePosition;
            }
            if (Input.GetMouseButton(0) && dragging)
            {
                Vector2 current = Input.mousePosition;
                Pan(current - previousPointer);
                previousPointer = current;
            }
            if (Input.GetMouseButtonUp(0)) dragging = false;
            float wheel = Input.mouseScrollDelta.y;
            if (Mathf.Abs(wheel) > 0.01f)
            {
                zoom = Mathf.Clamp(zoom - wheel * 12f, 110f, 360f);
                UpdateCamera();
            }
        }
    }

    private void Pan(Vector2 delta)
    {
        float scale = zoom / Mathf.Max(Screen.height, 1);
        cameraTarget.x = Mathf.Clamp(cameraTarget.x - delta.x * scale, 0f, CityWidth);
        cameraTarget.z = Mathf.Clamp(cameraTarget.z - delta.y * scale, 0f, CityDepth);
        UpdateCamera();
    }
}
