using UnityEngine;

/// <summary>
/// First production-oriented building set for Mafia Fathers.
/// Creates six distinct stylized city buildings with reusable materials.
/// Attach MFBuildingKitPreview to an empty GameObject and use the component menu
/// "Generate Building Showcase" inside Unity to inspect the set.
/// </summary>
public sealed class MFBuildingKitPreview : MonoBehaviour
{
    [ContextMenu("Generate Building Showcase")]
    public void Generate()
    {
        for (int i = transform.childCount - 1; i >= 0; i--)
            DestroyImmediate(transform.GetChild(i).gameObject);

        var mats = new Materials();
        CreateApartment(new Vector3(-24, 0, 0), mats, 0);
        CreateCornerShop(new Vector3(-8, 0, 0), mats);
        CreateOfficeTower(new Vector3(8, 0, 0), mats);
        CreateTownhouse(new Vector3(24, 0, 0), mats);
        CreateHotel(new Vector3(-8, 0, 19), mats);
        CreateCivicBuilding(new Vector3(12, 0, 19), mats);
    }

    private sealed class Materials
    {
        public readonly Material Sand = Make(new Color(.78f,.67f,.51f));
        public readonly Material Cream = Make(new Color(.88f,.81f,.68f));
        public readonly Material Terracotta = Make(new Color(.66f,.31f,.20f));
        public readonly Material Concrete = Make(new Color(.48f,.53f,.54f));
        public readonly Material Dark = Make(new Color(.13f,.18f,.21f));
        public readonly Material Glass = Make(new Color(.08f,.32f,.42f), .35f, .78f);
        public readonly Material Roof = Make(new Color(.20f,.24f,.25f));
        public readonly Material Green = Make(new Color(.16f,.37f,.22f));
        public readonly Material Gold = Make(new Color(.78f,.57f,.25f), .55f, .55f);
        public readonly Material Frame = Make(new Color(.91f,.86f,.74f), .08f, .38f);
        public readonly Material Accent = Make(new Color(.29f,.42f,.43f), .18f, .42f);
        public readonly Material Paving = Make(new Color(.58f,.57f,.51f));
        public readonly Material Foliage = Make(new Color(.19f,.39f,.20f));
    }

    private static Material Make(Color c, float metallic = 0f, float smooth = .28f)
    {
        Shader s = Shader.Find("Universal Render Pipeline/Lit");
        if (s == null) s = Shader.Find("Standard");
        var m = new Material(s) { color = c };
        if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", metallic);
        if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smooth);
        return m;
    }

    private Transform Root(string name, Vector3 p)
    {
        var g = new GameObject(name);
        g.transform.SetParent(transform, false);
        g.transform.localPosition = p;
        return g.transform;
    }

    private static void Part(Transform p, string n, Vector3 at, Vector3 size, Material m)
    {
        var g = GameObject.CreatePrimitive(PrimitiveType.Cube);
        g.name = n;
        g.transform.SetParent(p, false);
        g.transform.localPosition = at;
        g.transform.localScale = size;
        g.GetComponent<Renderer>().sharedMaterial = m;
        var c = g.GetComponent<Collider>();
        if (c) DestroyImmediate(c);
    }

    private static void AddWindowFrame(Transform r, float x, float y, float z, float w, float h, Materials m)
    {
        Part(r, "Window_Frame_Top", new Vector3(x, y + h * .5f, z - .045f), new Vector3(w + .22f, .13f, .16f), m.Frame);
        Part(r, "Window_Frame_Bottom", new Vector3(x, y - h * .5f, z - .045f), new Vector3(w + .22f, .13f, .16f), m.Frame);
        Part(r, "Window_Frame_Left", new Vector3(x - w * .5f, y, z - .045f), new Vector3(.12f, h, .16f), m.Frame);
        Part(r, "Window_Frame_Right", new Vector3(x + w * .5f, y, z - .045f), new Vector3(.12f, h, .16f), m.Frame);
        Part(r, "Window_Mullion", new Vector3(x, y, z - .09f), new Vector3(.07f, h, .08f), m.Frame);
    }

    private static void AddBalcony(Transform r, float x, float y, float z, Materials m)
    {
        Part(r, "Balcony_Slab", new Vector3(x,y-.95f,z-.48f), new Vector3(2.5f,.18f,1.05f), m.Concrete);
        Part(r, "Balcony_Rail_Top", new Vector3(x,y-.18f,z-.93f), new Vector3(2.5f,.1f,.1f), m.Gold);
        Part(r, "Balcony_Rail_Bottom", new Vector3(x,y-.85f,z-.93f), new Vector3(2.5f,.08f,.08f), m.Gold);
        for (int i=0;i<6;i++)
            Part(r, "Balcony_Baluster", new Vector3(x-1.05f+i*.42f,y-.52f,z-.93f), new Vector3(.055f,.62f,.055f), m.Gold);
    }

    private static void AddPlanter(Transform r, Vector3 p, Materials m)
    {
        Part(r, "Street_Planter", p, new Vector3(1.25f,.55f,1.1f), m.Paving);
        Part(r, "Planter_Greenery", p + Vector3.up*.48f, new Vector3(1.05f,.45f,.9f), m.Foliage);
    }

    private static void WindowGrid(Transform r, float width, float height, int floors, int columns, float z, Materials m, float sill = 0f)
    {
        for (int f = 0; f < floors; f++)
        for (int c = 0; c < columns; c++)
        {
            float x = -width * .5f + width * (c + .5f) / columns;
            float y = sill + 1.7f + f * (height / floors);
            float ww = width / columns * .48f;
            Part(r, "Recessed_Window", new Vector3(x,y,z), new Vector3(ww,1.35f,.12f), m.Glass);
            Part(r, "Window_Sill", new Vector3(x,y-.76f,z-.035f), new Vector3(ww+.18f,.12f,.2f), m.Cream);
            AddWindowFrame(r, x, y, z, ww, 1.35f, m);
        }
    }

    private void CreateApartment(Vector3 p, Materials m, int variant)
    {
        var r = Root("Building_Apartment_06F", p);
        Part(r,"Plinth",new Vector3(0,.45f,0),new Vector3(10, .9f, 8),m.Dark);
        Part(r,"Main_Facade",new Vector3(0,6.2f,0),new Vector3(9.2f,11.2f,7.2f),m.Sand);
        Part(r,"Roof_Cap",new Vector3(0,12.05f,0),new Vector3(9.8f,.55f,7.8f),m.Roof);
        Part(r,"Balcony_Left",new Vector3(-2.6f,5.1f,-3.75f),new Vector3(2.1f,.22f,.65f),m.Concrete);
        Part(r,"Balcony_Right",new Vector3(2.6f,9.1f,-3.75f),new Vector3(2.1f,.22f,.65f),m.Concrete);
        WindowGrid(r,8.1f,9.2f,4,4,-3.66f,m,1.4f);
        Part(r,"Entrance",new Vector3(0,1.7f,-3.72f),new Vector3(1.5f,2.8f,.18f),m.Dark);
        AddBalcony(r,-2.6f,5.1f,-3.75f,m);
        AddBalcony(r,2.6f,9.1f,-3.75f,m);
        Part(r,"Facade_Cornice",new Vector3(0,11.65f,-3.72f),new Vector3(9.5f,.28f,.28f),m.Cream);
        Part(r,"Entrance_Canopy",new Vector3(0,3.25f,-4.15f),new Vector3(3.1f,.2f,1.05f),m.Roof);
        AddPlanter(r,new Vector3(-4.1f,.55f,-4.9f),m);
        AddPlanter(r,new Vector3(4.1f,.55f,-4.9f),m);
        Part(r,"Roof_Access",new Vector3(2.8f,13.0f,1.6f),new Vector3(2.2f,1.4f,2.1f),m.Cream);
        for(int i=0;i<3;i++) Part(r,"Roof_Solar_Panel",new Vector3(-2.7f+i*1.7f,12.42f,1.8f),new Vector3(1.3f,.12f,1.1f),m.Glass);
    }

    private void CreateCornerShop(Vector3 p, Materials m)
    {
        var r=Root("Building_Corner_Shop",p);
        Part(r,"Shop_Base",new Vector3(0,2.1f,0),new Vector3(9,4.2f,7),m.Cream);
        Part(r,"Sign_Band",new Vector3(0,4.05f,-3.58f),new Vector3(8.6f,.8f,.18f),m.Terracotta);
        Part(r,"Shopfront_Glass",new Vector3(0,2.1f,-3.57f),new Vector3(7.2f,2.3f,.14f),m.Glass);
        Part(r,"Door_Frame",new Vector3(2.9f,2.1f,-3.68f),new Vector3(.95f,2.5f,.2f),m.Dark);
        Part(r,"Flat_Roof",new Vector3(0,4.35f,0),new Vector3(9.5f,.5f,7.5f),m.Roof);
        Part(r,"Awning",new Vector3(0,3.15f,-4.15f),new Vector3(8.8f,.22f,1.1f),m.Terracotta);
        for(int i=0;i<4;i++) Part(r,"Awning_Stripe",new Vector3(-3.3f+i*2.2f,3.3f,-4.16f),new Vector3(.08f,.08f,1.05f),m.Cream);
        Part(r,"Rooftop_AC",new Vector3(-2.8f,5.1f,1.7f),new Vector3(1.4f,.9f,1.2f),m.Concrete);
        Part(r,"Side_Display_Window",new Vector3(4.58f,2.1f,0f),new Vector3(.14f,2.1f,3.5f),m.Glass);
        Part(r,"Shop_Sign_Light_Left",new Vector3(-3.6f,4.65f,-3.72f),new Vector3(.16f,.16f,.16f),m.Gold);
        Part(r,"Shop_Sign_Light_Right",new Vector3(3.6f,4.65f,-3.72f),new Vector3(.16f,.16f,.16f),m.Gold);
        AddPlanter(r,new Vector3(-4.8f,.45f,-4.2f),m);
    }

    private void CreateOfficeTower(Vector3 p, Materials m)
    {
        var r=Root("Building_Office_Tower",p);
        Part(r,"Podium",new Vector3(0,1.2f,0),new Vector3(10,2.4f,8),m.Concrete);
        Part(r,"Tower_Core",new Vector3(0,9.2f,0),new Vector3(7.6f,14f,6.2f),m.Dark);
        for(int f=0;f<7;f++)
        {
            float y=3.5f+f*1.85f;
            Part(r,"Glass_Floor_Band",new Vector3(0,y,-3.13f),new Vector3(7.3f,1.05f,.12f),m.Glass);
            Part(r,"Spandrel_Band",new Vector3(0,y-.58f,-3.2f),new Vector3(7.5f,.16f,.2f),m.Gold);
        }
        Part(r,"Crown",new Vector3(0,16.5f,0),new Vector3(8.4f,1f,7),m.Concrete);
        Part(r,"Sign_Core",new Vector3(0,17.5f,0),new Vector3(2.2f,1f,2.2f),m.Gold);
        Part(r,"Lobby",new Vector3(0,1.8f,-4.08f),new Vector3(3.6f,2.5f,.16f),m.Glass);
        for(int i=0;i<8;i++)
            Part(r,"Vertical_Facade_Fin",new Vector3(-3.3f+i*.94f,9.5f,-3.25f),new Vector3(.09f,13.4f,.22f),m.Concrete);
        Part(r,"Roof_Crown_Left",new Vector3(-3.65f,17.25f,0),new Vector3(.35f,1.5f,6.5f),m.Gold);
        Part(r,"Roof_Crown_Right",new Vector3(3.65f,17.25f,0),new Vector3(.35f,1.5f,6.5f),m.Gold);
        AddPlanter(r,new Vector3(-4.2f,.35f,-4.4f),m);
        AddPlanter(r,new Vector3(4.2f,.35f,-4.4f),m);
    }

    private void CreateTownhouse(Vector3 p, Materials m)
    {
        var r=Root("Building_Townhouse",p);
        Part(r,"Main_House",new Vector3(0,3.2f,0),new Vector3(7.2f,6.4f,6.5f),m.Terracotta);
        Part(r,"Roof_Main",new Vector3(0,6.8f,0),new Vector3(8,1.1f,7.2f),m.Roof);
        Part(r,"Front_Gable",new Vector3(0,8f,-.3f),new Vector3(5.4f,1.6f,5.2f),m.Terracotta);
        Part(r,"Door",new Vector3(0,1.6f,-3.32f),new Vector3(1.2f,2.8f,.16f),m.Dark);
        for(int i=0;i<2;i++) Part(r,"Front_Window",new Vector3(-2.1f+i*4.2f,4.3f,-3.34f),new Vector3(1.5f,1.8f,.16f),m.Glass);
        Part(r,"Porch",new Vector3(0,2.9f,-4.05f),new Vector3(3.6f,.22f,1.4f),m.Cream);
        Part(r,"Chimney",new Vector3(2.4f,8.1f,1.7f),new Vector3(.9f,2.2f,.9f),m.Concrete);
        Part(r,"Garden_Planter",new Vector3(-3.2f,.45f,-4.2f),new Vector3(1.1f,.9f,1.1f),m.Green);
        Part(r,"Roof_Ridge",new Vector3(0,7.48f,0),new Vector3(8.2f,.22f,.28f),m.Gold);
        Part(r,"Window_Shutter_Left",new Vector3(-2.95f,4.3f,-3.45f),new Vector3(.28f,2.05f,.2f),m.Green);
        Part(r,"Window_Shutter_Right",new Vector3(2.95f,4.3f,-3.45f),new Vector3(.28f,2.05f,.2f),m.Green);
        AddPlanter(r,new Vector3(3.2f,.45f,-4.2f),m);
    }

    private void CreateHotel(Vector3 p, Materials m)
    {
        var r=Root("Building_Hotel",p);
        Part(r,"Hotel_Base",new Vector3(0,1,0),new Vector3(11,2,8),m.Cream);
        Part(r,"Hotel_Tower",new Vector3(0,8.3f,0),new Vector3(9.4f,13f,7),m.Sand);
        Part(r,"Central_Glass",new Vector3(0,8.4f,-3.56f),new Vector3(2.2f,12f,.16f),m.Glass);
        WindowGrid(r,8.8f,10.5f,6,4,-3.58f,m,2.2f);
        Part(r,"Entrance_Canopy",new Vector3(0,2.7f,-4.6f),new Vector3(5.5f,.35f,2),m.Dark);
        Part(r,"Hotel_Sign",new Vector3(0,3.6f,-4.08f),new Vector3(4.2f,.65f,.18f),m.Gold);
        Part(r,"Pool",new Vector3(0,.2f,5.6f),new Vector3(7, .35f,3),m.Glass);
        Part(r,"Pool_Deck",new Vector3(0,.05f,5.6f),new Vector3(9,.15f,4.5f),m.Cream);
        for(int i=0;i<5;i++)
            Part(r,"Hotel_Balcony",new Vector3(-3.3f+i*1.65f,6.2f,-3.72f),new Vector3(1.25f,.12f,.48f),m.Gold);
        Part(r,"Hotel_Canopy_Support_Left",new Vector3(-2.3f,1.65f,-5.2f),new Vector3(.16f,2.1f,.16f),m.Gold);
        Part(r,"Hotel_Canopy_Support_Right",new Vector3(2.3f,1.65f,-5.2f),new Vector3(.16f,2.1f,.16f),m.Gold);
        AddPlanter(r,new Vector3(-5.4f,.55f,-4.5f),m);
        AddPlanter(r,new Vector3(5.4f,.55f,-4.5f),m);
    }

    private void CreateCivicBuilding(Vector3 p, Materials m)
    {
        var r=Root("Building_Civic_Hall",p);
        Part(r,"Main_Wing",new Vector3(0,2.8f,0),new Vector3(12,5.6f,8),m.Cream);
        Part(r,"Central_Block",new Vector3(0,5.2f,-.4f),new Vector3(5.2f,4.8f,6.5f),m.Concrete);
        Part(r,"Portico_Roof",new Vector3(0,7.8f,-4.3f),new Vector3(7.2f,.65f,2.2f),m.Roof);
        for(int i=0;i<5;i++)
        {
            float x=-2.5f+i*1.25f;
            Part(r,"Civic_Column",new Vector3(x,3.8f,-4.95f),new Vector3(.34f,5.5f,.34f),m.Cream);
        }
        Part(r,"Steps",new Vector3(0,.45f,-5.4f),new Vector3(8,.5f,2),m.Concrete);
        Part(r,"Flag_Pole",new Vector3(4.6f,8f,2.4f),new Vector3(.12f,6f,.12f),m.Gold);
        Part(r,"Roof_Cap",new Vector3(0,8.2f,0),new Vector3(5.8f,.45f,7),m.Roof);
        Part(r,"Facade_Cornice",new Vector3(0,5.85f,-4.12f),new Vector3(12.3f,.28f,.28f),m.Gold);
        Part(r,"Flag",new Vector3(5.25f,10.25f,2.4f),new Vector3(1.2f,.65f,.06f),m.Terracotta);
        for(int i=0;i<4;i++)
            Part(r,"Side_Window",new Vector3(6.08f,3.3f,-2.5f+i*1.6f),new Vector3(.14f,1.8f,1.05f),m.Glass);
        AddPlanter(r,new Vector3(-4.8f,.45f,-5.7f),m);
        AddPlanter(r,new Vector3(4.8f,.45f,-5.7f),m);
    }
}