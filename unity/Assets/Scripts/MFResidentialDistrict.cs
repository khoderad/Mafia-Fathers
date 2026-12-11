using UnityEngine;

/// <summary>
/// Stylized residential district kit for Mafia Fathers.
/// Procedural low-poly/isometric apartment assets; no pedestrian characters.
/// </summary>
public sealed class MFResidentialDistrict : MonoBehaviour
{
    private Material wall, cream, stone, dark, glass, roof, trim, green, gold, road, planter;
    public void Generate()
    {
        for (int i=transform.childCount-1;i>=0;i--) DestroyImmediate(transform.GetChild(i).gameObject);
        wall=Mat(new Color(.72f,.61f,.48f)); cream=Mat(new Color(.88f,.81f,.68f));
        stone=Mat(new Color(.48f,.48f,.45f)); dark=Mat(new Color(.16f,.20f,.24f));
        glass=Mat(new Color(.08f,.34f,.46f),.25f,.72f); roof=Mat(new Color(.20f,.25f,.29f));
        trim=Mat(new Color(.83f,.68f,.45f),.35f,.45f); green=Mat(new Color(.18f,.39f,.20f));
        gold=Mat(new Color(.75f,.52f,.25f),.55f,.55f); road=Mat(new Color(.22f,.24f,.24f));
        planter=Mat(new Color(.52f,.48f,.39f));
        Slab("Residential_Plot",new Vector3(0,-.15f,2),new Vector3(66,.3f,48),stone);
        Slab("Front_Promenade",new Vector3(0,.02f,-18.8f),new Vector3(62,.12f,4),cream);
        Slab("Internal_Drive",new Vector3(0,.03f,1),new Vector3(4,.12f,40),road);
        Apartment(new Vector3(-14,0,7),5,wall,8.2f);
        Apartment(new Vector3(14,0,7),7,Mat(new Color(.79f,.72f,.61f)),9.5f);
        Townhouse(new Vector3(-14,0,-10));
        Villa(new Vector3(13,0,-10));
        SkylineTower(new Vector3(-15,0,19),9,new Color(.77f,.72f,.64f),new Color(.17f,.28f,.40f));
        SkylineTower(new Vector3(15,0,19),12,new Color(.66f,.61f,.54f),new Color(.12f,.23f,.35f));
        StreetTrees();
    }
    Material Mat(Color c,float metal=0,float smooth=.28f)
    {
        Shader s=Shader.Find("Universal Render Pipeline/Lit"); if(s==null)s=Shader.Find("Standard");
        var m=new Material(s); m.color=c;
        if(m.HasProperty("_Metallic"))m.SetFloat("_Metallic",metal);
        if(m.HasProperty("_Smoothness"))m.SetFloat("_Smoothness",smooth);
        return m;
    }
    void Slab(string n,Vector3 p,Vector3 s,Material m)
    {
        var g=GameObject.CreatePrimitive(PrimitiveType.Cube);g.name=n;g.transform.SetParent(transform,false);
        g.transform.localPosition=p;g.transform.localScale=s;g.GetComponent<Renderer>().sharedMaterial=m;
        Destroy(g.GetComponent<Collider>());
    }
    void Apartment(Vector3 p,int floors,Material facade,float floorHeight)
    {
        var r=new GameObject("Residential_Apartment_"+floors+"_Floors").transform;r.SetParent(transform,false);r.localPosition=p;
        float h=floors*floorHeight;
        SlabAt(r,"Foundation",new Vector3(0,.5f,0),new Vector3(15,1,11),dark);
        SlabAt(r,"Main_Building",new Vector3(0,h*.5f+1,0),new Vector3(13.8f,h,9.8f),facade);
        SlabAt(r,"Roof_Parapet",new Vector3(0,h+1.7f,0),new Vector3(14.5f,.65f,10.5f),cream);
        SlabAt(r,"Flat_Roof",new Vector3(0,h+1.3f,0),new Vector3(13.9f,.2f,9.9f),roof);
        for(int f=0;f<floors;f++)
        {
            float y=2.4f+f*floorHeight;
            for(int c=0;c<4;c++)
            {
                float x=-5.1f+c*3.4f;
                SlabAt(r,"Blue_Glass_Window",new Vector3(x,y,-4.98f),new Vector3(1.65f,2.05f,.12f),glass);
                SlabAt(r,"Window_Top_Trim",new Vector3(x,y+1.08f,-5.06f),new Vector3(1.85f,.12f,.16f),cream);
                SlabAt(r,"Window_Sill",new Vector3(x,y-1.08f,-5.06f),new Vector3(1.9f,.16f,.2f),cream);
                SlabAt(r,"Balcony_Deck",new Vector3(x,y-1.05f,-5.75f),new Vector3(2.65f,.18f,1.25f),stone);
                SlabAt(r,"Balcony_Rail",new Vector3(x,y-.48f,-6.32f),new Vector3(2.65f,.1f,.1f),trim);
                for(int b=0;b<5;b++) SlabAt(r,"Balcony_Baluster",new Vector3(x-1.15f+b*.575f,y-.78f,-6.32f),new Vector3(.055f,.55f,.06f),cream);
            }
            for(int c=0;c<3;c++)
            {
                float z=-3.1f+c*3.1f;
                SlabAt(r,"Side_Window",new Vector3(6.96f,y,z),new Vector3(.12f,1.8f,1.65f),glass);
            }
            SlabAt(r,"Floor_Belt",new Vector3(0,y-1.42f,-5.02f),new Vector3(13.9f,.12f,.18f),trim);
        }
        SlabAt(r,"Entrance_Glass",new Vector3(0,2.1f,-5.03f),new Vector3(2.3f,3.1f,.14f),dark);
        SlabAt(r,"Entrance_Canopy",new Vector3(0,3.8f,-5.7f),new Vector3(4.4f,.22f,1.35f),roof);
        SlabAt(r,"Rooftop_Utility",new Vector3(4.2f,h+2.05f,2.5f),new Vector3(2.4f,1.1f,2),stone);
        for(int i=0;i<3;i++) SlabAt(r,"Solar_Panel",new Vector3(-4+i*2,h+1.55f,2.4f),new Vector3(1.5f,.12f,1.15f),glass);
        PlanterAt(r,new Vector3(-5,.9f,-7.2f));PlanterAt(r,new Vector3(5,.9f,-7.2f));
    }
    void SkylineTower(Vector3 p,int floors,Color facadeColor,Color glassColor)
    {
        var root=new GameObject("Residential_Skyline_Tower_"+floors+"_Floors").transform;
        root.SetParent(transform,false);root.localPosition=p;
        Material facade=Mat(facadeColor), towerGlass=Mat(glassColor,.38f,.78f);
        Material balconyGlass=Mat(new Color(.28f,.55f,.66f),.48f,.82f);
        Material accent=Mat(new Color(.82f,.69f,.49f),.42f,.5f);
        float floorH=3.15f, height=floors*floorH;
        SlabAt(root,"Tower_Podium",new Vector3(0,1.1f,0),new Vector3(15.5f,2.2f,12.5f),dark);
        SlabAt(root,"Tower_Main_Volume",new Vector3(0,height*.5f+2.2f,0),new Vector3(11.8f,height,9.2f),facade);
        SlabAt(root,"Tower_Roof_Cap",new Vector3(0,height+2.55f,0),new Vector3(12.8f,.65f,10.2f),accent);
        SlabAt(root,"Tower_Rooftop",new Vector3(0,height+2.95f,0),new Vector3(11.9f,.18f,9.3f),roof);
        for(int col=0;col<4;col++)
        {
            float x=-4.35f+col*2.9f;
            SlabAt(root,"Full_Height_Glass_Bay",new Vector3(x,height*.5f+2.25f,-4.67f),new Vector3(1.95f,height-.35f,.13f),towerGlass);
            SlabAt(root,"Vertical_Facade_Fin",new Vector3(x-1.12f,height*.5f+2.25f,-4.82f),new Vector3(.16f,height+.15f,.22f),accent);
        }
        for(int floor=0;floor<floors;floor++)
        {
            float y=3.65f+floor*floorH;
            SlabAt(root,"Continuous_Floor_Band",new Vector3(0,y,-4.78f),new Vector3(11.9f,.11f,.2f),accent);
            if(floor>0 && floor%2==0)
            {
                SlabAt(root,"Cantilever_Balcony",new Vector3(0,y+.42f,-5.35f),new Vector3(11.9f,.16f,1.15f),stone);
                SlabAt(root,"Glass_Balcony_Rail",new Vector3(0,y+.9f,-5.9f),new Vector3(11.9f,.08f,.08f),balconyGlass);
                for(int post=0;post<13;post++)
                    SlabAt(root,"Balcony_Rail_Post",new Vector3(-5.7f+post*.95f,y+.65f,-5.9f),new Vector3(.055f,.48f,.06f),accent);
            }
        }
        for(int floor=0;floor<floors;floor++)
        for(int bay=0;bay<2;bay++)
        {
            float z=-2.2f+bay*4.4f, y=3.8f+floor*floorH;
            SlabAt(root,"Side_Glass_Bay",new Vector3(5.98f,y,z),new Vector3(.13f,2.35f,2.15f),towerGlass);
        }
        SlabAt(root,"Grand_Entrance_Glass",new Vector3(0,2.15f,-4.72f),new Vector3(3.2f,3.6f,.16f),dark);
        SlabAt(root,"Entrance_Canopy",new Vector3(0,4.05f,-5.55f),new Vector3(5.2f,.24f,1.7f),accent);
        SlabAt(root,"Rooftop_Core",new Vector3(2.8f,height+3.8f,1.7f),new Vector3(2.5f,1.35f,2.2f),stone);
        for(int panel=0;panel<3;panel++)
            SlabAt(root,"Roof_Solar_Array",new Vector3(-3.7f+panel*2.1f,height+3.1f,2.2f),new Vector3(1.75f,.1f,1.25f),towerGlass);
        PlanterAt(root,new Vector3(-5.9f,1.2f,-6.8f));
        PlanterAt(root,new Vector3(5.9f,1.2f,-6.8f));
    }

    void Townhouse(Vector3 p)
    {
        var r=new GameObject("Residential_Townhouse").transform;r.SetParent(transform,false);r.localPosition=p;
        SlabAt(r,"House_Body",new Vector3(0,3.1f,0),new Vector3(9,6.2f,7.5f),wall);
        SlabAt(r,"Upper_Floor",new Vector3(0,6.8f,0),new Vector3(8.8f,1.1f,7.3f),cream);
        SlabAt(r,"Roof",new Vector3(0,7.5f,0),new Vector3(9.5f,.5f,8),roof);
        for(int i=0;i<3;i++) SlabAt(r,"Front_Window",new Vector3(-3+i*3,4.4f,-3.82f),new Vector3(1.45f,1.8f,.14f),glass);
        SlabAt(r,"Front_Door",new Vector3(0,1.5f,-3.85f),new Vector3(1.25f,2.7f,.16f),dark);
        SlabAt(r,"Porch_Roof",new Vector3(0,3,-4.55f),new Vector3(3.2f,.2f,1.5f),trim);
        SlabAt(r,"Chimney",new Vector3(3,8.1f,2),new Vector3(.9f,1.5f,.9f),stone);
        PlanterAt(r,new Vector3(-3.7f,.5f,-4.8f));PlanterAt(r,new Vector3(3.7f,.5f,-4.8f));
    }
    void Villa(Vector3 p)
    {
        var r=new GameObject("Residential_Modern_Villa").transform;r.SetParent(transform,false);r.localPosition=p;
        SlabAt(r,"Villa_Lower",new Vector3(0,2.2f,0),new Vector3(10,4.4f,8),cream);
        SlabAt(r,"Villa_Upper",new Vector3(1,5.2f,0),new Vector3(8,2.2f,7),wall);
        SlabAt(r,"Roof",new Vector3(0,6.5f,0),new Vector3(10.8f,.45f,8.8f),roof);
        SlabAt(r,"Panoramic_Glass",new Vector3(1,4.8f,-3.58f),new Vector3(6.2f,2.5f,.12f),glass);
        SlabAt(r,"Terrace_Slab",new Vector3(0,3.9f,-4.55f),new Vector3(7,.18f,1.8f),stone);
        SlabAt(r,"Terrace_Rail",new Vector3(0,4.55f,-5.35f),new Vector3(7,.1f,.1f),trim);
        SlabAt(r,"Garage_Door",new Vector3(-3.3f,1.5f,-4.08f),new Vector3(2.8f,2.5f,.12f),dark);
        PlanterAt(r,new Vector3(-4.5f,.5f,-5.2f));PlanterAt(r,new Vector3(4.5f,.5f,-5.2f));
    }
    void SlabAt(Transform r,string n,Vector3 p,Vector3 s,Material m)
    {
        var g=GameObject.CreatePrimitive(PrimitiveType.Cube);g.name=n;g.transform.SetParent(r,false);
        g.transform.localPosition=p;g.transform.localScale=s;g.GetComponent<Renderer>().sharedMaterial=m;Destroy(g.GetComponent<Collider>());
    }
    void PlanterAt(Transform r,Vector3 p)
    {
        SlabAt(r,"Planter_Box",p,new Vector3(1.6f,.55f,1.25f),planter);
        SlabAt(r,"Shrub",p+Vector3.up*.42f,new Vector3(1.25f,.48f,.95f),green);
    }
    void StreetTrees()
    {
        for(int i=0;i<6;i++)
        {
            float x=-20+i*8;
            Slab("Tree_Planter",new Vector3(x,.25f,-15),new Vector3(2.4f,.5f,2.4f),planter);
            var trunk=GameObject.CreatePrimitive(PrimitiveType.Cylinder);trunk.name="Residential_Tree_Trunk";
            trunk.transform.SetParent(transform,false);trunk.transform.localPosition=new Vector3(x,1.45f,-15);trunk.transform.localScale=new Vector3(.35f,1.2f,.35f);
            trunk.GetComponent<Renderer>().sharedMaterial=wall;Destroy(trunk.GetComponent<Collider>());
            var crown=GameObject.CreatePrimitive(PrimitiveType.Sphere);crown.name="Residential_Tree_Crown";
            crown.transform.SetParent(transform,false);crown.transform.localPosition=new Vector3(x,3.4f,-15);crown.transform.localScale=Vector3.one*2.6f;
            crown.GetComponent<Renderer>().sharedMaterial=green;Destroy(crown.GetComponent<Collider>());
        }
    }
}