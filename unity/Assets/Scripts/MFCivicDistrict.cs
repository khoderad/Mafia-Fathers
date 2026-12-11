using UnityEngine;

/// <summary>Stages 18-20: civic, healthcare and leisure/cultural facilities.</summary>
public sealed class MFCivicDistrict : MonoBehaviour
{
    public void Generate()
    {
        Government(new Vector3(0,0,0));
        Hospital(new Vector3(32,0,0));
        CultureCenter(new Vector3(0,0,32));
        Stadium(new Vector3(32,0,32));
    }

    private void Government(Vector3 p)
    {
        var r=Root("Civic_Government_Hall",p);
        MFPrimitiveFactory.Box(r,"Government_Base",new Vector3(0,.8f,0),new Vector3(21,1.6f,15),new Color(.58f,.59f,.55f));
        MFPrimitiveFactory.Box(r,"Government_Main",new Vector3(0,5.2f,0),new Vector3(18,7.2f,12),new Color(.82f,.77f,.65f));
        MFPrimitiveFactory.Box(r,"Government_Roof",new Vector3(0,9f,0),new Vector3(19,.55f,13),new Color(.19f,.24f,.27f));
        for(int i=0;i<7;i++)
        {
            float x=-7.2f+i*2.4f;
            MFPrimitiveFactory.Cylinder(r,"Government_Column",new Vector3(x,4.5f,-6.2f),new Vector3(.42f,4.1f,.42f),new Color(.91f,.86f,.75f));
        }
        MFPrimitiveFactory.Box(r,"Government_Entrance",new Vector3(0,2.5f,-6.25f),new Vector3(3.2f,4.4f,.2f),new Color(.1f,.24f,.31f));
        MFPrimitiveFactory.Box(r,"Government_Flag_Roof",new Vector3(0,10.2f,0),new Vector3(.18f,2.2f,.18f),new Color(.72f,.68f,.56f));
        MFPrimitiveFactory.Box(r,"Government_Flag",new Vector3(.9f,10.8f,0),new Vector3(1.5f,.75f,.08f),new Color(.72f,.19f,.13f));
        Steps(r,new Vector3(0,.15f,-8));
    }

    private void Hospital(Vector3 p)
    {
        var r=Root("Healthcare_Hospital",p);
        MFPrimitiveFactory.Box(r,"Hospital_Base",new Vector3(0,.7f,0),new Vector3(22,1.4f,16),new Color(.57f,.62f,.62f));
        MFPrimitiveFactory.Box(r,"Hospital_Wing_Left",new Vector3(-5,5.2f,0),new Vector3(10,8.5f,13),new Color(.83f,.86f,.82f));
        MFPrimitiveFactory.Box(r,"Hospital_Wing_Right",new Vector3(5,5.2f,0),new Vector3(10,8.5f,13),new Color(.76f,.81f,.81f));
        MFPrimitiveFactory.Box(r,"Hospital_Central_Glass",new Vector3(0,5.4f,-6.65f),new Vector3(5,8.2f,.18f),new Color(.08f,.34f,.45f),.2f,.68f);
        MFPrimitiveFactory.Box(r,"Hospital_Roof",new Vector3(0,9.7f,0),new Vector3(21,.5f,14),new Color(.18f,.25f,.28f));
        MFPrimitiveFactory.Box(r,"Hospital_Cross_Horizontal",new Vector3(0,8.4f,-6.85f),new Vector3(3.4f,.72f,.18f),new Color(.78f,.12f,.12f));
        MFPrimitiveFactory.Box(r,"Hospital_Cross_Vertical",new Vector3(0,8.4f,-6.87f),new Vector3(.72f,3.4f,.18f),new Color(.78f,.12f,.12f));
        MFPrimitiveFactory.Box(r,"Hospital_Entrance_Canopy",new Vector3(0,2.1f,-8.4f),new Vector3(7,.3f,2.4f),new Color(.12f,.3f,.38f));
        for(int floor=0;floor<3;floor++) for(int col=0;col<4;col++)
            MFPrimitiveFactory.Box(r,"Hospital_Window",new Vector3(-8+col*5.2f,3.4f+floor*2.2f,-6.62f),new Vector3(2.1f,1.2f,.12f),new Color(.12f,.37f,.46f));
        MFPrimitiveFactory.Box(r,"Hospital_Ambulance_Bay",new Vector3(0,.2f,-11f),new Vector3(10,.2f,3),new Color(.35f,.39f,.39f));
    }

    private void CultureCenter(Vector3 p)
    {
        var r=Root("Leisure_Cultural_Center",p);
        MFPrimitiveFactory.Box(r,"Culture_Podium",new Vector3(0,1,0),new Vector3(20,2,14),new Color(.65f,.58f,.47f));
        MFPrimitiveFactory.Box(r,"Culture_Glass_Facade",new Vector3(0,5,0),new Vector3(18,6,12),new Color(.08f,.31f,.42f),.25f,.7f);
        MFPrimitiveFactory.Box(r,"Culture_Roof",new Vector3(0,8.2f,0),new Vector3(20,.6f,14),new Color(.18f,.22f,.25f));
        MFPrimitiveFactory.Box(r,"Culture_Art_Canopy",new Vector3(0,2.4f,-8.2f),new Vector3(12,.35f,2.4f),new Color(.79f,.48f,.2f),.12f,.42f);
        for(int i=0;i<5;i++) MFPrimitiveFactory.Box(r,"Culture_Sunshade",new Vector3(-7+i*3.5f,6.2f,-6.2f),new Vector3(.25f,5.5f,.3f),new Color(.83f,.77f,.63f));
        MFPrimitiveFactory.Sphere(r,"Culture_Sculpture",new Vector3(0,2.2f,-11f),new Vector3(2.4f,2.4f,2.4f),new Color(.76f,.48f,.19f));
    }

    private void Stadium(Vector3 p)
    {
        var r=Root("Leisure_Arena",p);
        MFPrimitiveFactory.Cylinder(r,"Arena_Bowl",new Vector3(0,2.1f,0),new Vector3(10,2.1f,8),new Color(.73f,.73f,.67f));
        MFPrimitiveFactory.Cylinder(r,"Arena_Roof_Ring",new Vector3(0,4.3f,0),new Vector3(10.8f,.35f,8.8f),new Color(.16f,.24f,.29f));
        MFPrimitiveFactory.Cylinder(r,"Arena_Field",new Vector3(0,3.3f,0),new Vector3(6.5f,.12f,4.8f),new Color(.18f,.39f,.2f));
        MFPrimitiveFactory.Box(r,"Arena_Entry",new Vector3(0,1.5f,-8.2f),new Vector3(7,2.6f,.5f),new Color(.08f,.31f,.42f));
        for(int i=0;i<4;i++) MFPrimitiveFactory.Box(r,"Arena_Floodlight",new Vector3(-7+i*4.7f,6.8f,5.5f),new Vector3(.25f,5,.25f),new Color(.57f,.59f,.57f),.4f,.5f);
    }

    private void Steps(Transform r,Vector3 p)
    {
        for(int i=0;i<4;i++) MFPrimitiveFactory.Box(r,"Government_Step",p+new Vector3(0,i*.22f,-i*.7f),new Vector3(12-i*1.1f,.2f,.8f),new Color(.67f,.64f,.57f));
    }

    private Transform Root(string n,Vector3 p){var g=new GameObject(n);g.transform.SetParent(transform,false);g.transform.localPosition=p;return g.transform;}
}
