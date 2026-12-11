using UnityEngine;

/// <summary>Stage 17: commercial landmarks and street-facing retail blocks.</summary>
public sealed class MFCommercialDistrict : MonoBehaviour
{
    public void Generate()
    {
        Mall(new Vector3(0, 0, 0));
        Supermarket(new Vector3(29, 0, 0));
        RetailRow(new Vector3(0, 0, 29));
        Restaurant(new Vector3(29, 0, 29));
    }

    private void Mall(Vector3 p)
    {
        var r = Root("Commercial_Mall", p);
        MFPrimitiveFactory.Box(r,"Mall_Podium",new Vector3(0,1.1f,0),new Vector3(23,2.2f,17),new Color(.57f,.59f,.56f));
        MFPrimitiveFactory.Box(r,"Mall_Glass_Wing",new Vector3(0,6.1f,0),new Vector3(21,8,14),new Color(.08f,.32f,.42f),.28f,.72f);
        MFPrimitiveFactory.Box(r,"Mall_Stone_Left",new Vector3(-8.1f,6.1f,-7.2f),new Vector3(4.5f,8, .45f),new Color(.82f,.75f,.62f));
        MFPrimitiveFactory.Box(r,"Mall_Stone_Right",new Vector3(8.1f,6.1f,-7.2f),new Vector3(4.5f,8,.45f),new Color(.82f,.75f,.62f));
        MFPrimitiveFactory.Box(r,"Mall_Roof_Cap",new Vector3(0,10.25f,0),new Vector3(22, .65f,15),new Color(.17f,.23f,.25f));
        MFPrimitiveFactory.Box(r,"Mall_Sign_Band",new Vector3(0,8.9f,-7.35f),new Vector3(10,1.1f,.35f),new Color(.83f,.48f,.16f),.2f,.45f);
        MFPrimitiveFactory.Box(r,"Mall_Entrance_Canopy",new Vector3(0,2.8f,-9.1f),new Vector3(7,.35f,3.2f),new Color(.12f,.2f,.23f),.2f,.4f);
        for(int i=0;i<5;i++) MFPrimitiveFactory.Box(r,"Mall_Facade_Mullion",new Vector3(-8+i*4,6,-7.25f),new Vector3(.16f,7.3f,.2f),new Color(.82f,.83f,.78f));
        for(int i=0;i<4;i++) MFPrimitiveFactory.Box(r,"Mall_Roof_Skylight",new Vector3(-7+i*4.6f,10.65f,2.4f),new Vector3(2.6f,.18f,4),new Color(.12f,.36f,.48f),.3f,.7f);
        Parking(r,new Vector3(0,.14f,-13));
    }

    private void Supermarket(Vector3 p)
    {
        var r=Root("Commercial_Supermarket",p);
        MFPrimitiveFactory.Box(r,"Market_Body",new Vector3(0,3.2f,0),new Vector3(16,6.4f,12),new Color(.84f,.79f,.67f));
        MFPrimitiveFactory.Box(r,"Market_Roof",new Vector3(0,6.55f,0),new Vector3(16.8f,.55f,12.8f),new Color(.19f,.26f,.29f));
        MFPrimitiveFactory.Box(r,"Market_Glass_Front",new Vector3(0,2.8f,-6.08f),new Vector3(12,3.7f,.15f),new Color(.08f,.31f,.42f),.25f,.7f);
        MFPrimitiveFactory.Box(r,"Market_Sign",new Vector3(0,5.25f,-6.2f),new Vector3(10,.85f,.28f),new Color(.76f,.19f,.13f));
        MFPrimitiveFactory.Box(r,"Market_Entrance",new Vector3(0,1.65f,-6.22f),new Vector3(2.2f,3.1f,.2f),new Color(.12f,.19f,.22f));
        for(int i=0;i<3;i++) MFPrimitiveFactory.Box(r,"Market_Roof_HVAC",new Vector3(-5+i*5,7.1f,2),new Vector3(1.7f,.85f,1.4f),new Color(.54f,.58f,.57f));
        Parking(r,new Vector3(0,.12f,-9.5f));
    }

    private void RetailRow(Vector3 p)
    {
        var r=Root("Commercial_Retail_Row",p);
        Color[] colors={new Color(.76f,.37f,.22f),new Color(.22f,.43f,.49f),new Color(.78f,.66f,.43f)};
        for(int i=0;i<3;i++)
        {
            float x=-8+i*8;
            MFPrimitiveFactory.Box(r,"Retail_Unit",new Vector3(x,2.4f,0),new Vector3(7.5f,4.8f,8),new Color(.83f,.78f,.67f));
            MFPrimitiveFactory.Box(r,"Retail_Storefront",new Vector3(x,2,-4.08f),new Vector3(5.8f,2.7f,.14f),new Color(.08f,.32f,.42f),.2f,.7f);
            MFPrimitiveFactory.Box(r,"Retail_Awning",new Vector3(x,3.85f,-4.7f),new Vector3(7.2f,.28f,1.4f),colors[i]);
            MFPrimitiveFactory.Box(r,"Retail_Sign",new Vector3(x,4.35f,-4.1f),new Vector3(5.4f,.55f,.18f),colors[i]);
            MFPrimitiveFactory.Box(r,"Retail_Roof",new Vector3(x,4.95f,0),new Vector3(7.8f,.35f,8.3f),new Color(.2f,.25f,.27f));
        }
    }

    private void Restaurant(Vector3 p)
    {
        var r=Root("Commercial_Restaurant_Cafe",p);
        MFPrimitiveFactory.Box(r,"Cafe_Body",new Vector3(0,2.7f,0),new Vector3(12,5.4f,10),new Color(.76f,.68f,.53f));
        MFPrimitiveFactory.Box(r,"Cafe_Glass",new Vector3(0,2.5f,-5.08f),new Vector3(8,3.2f,.14f),new Color(.09f,.34f,.43f),.22f,.72f);
        MFPrimitiveFactory.Box(r,"Cafe_Roof",new Vector3(0,5.6f,0),new Vector3(12.8f,.5f,10.8f),new Color(.16f,.22f,.25f));
        MFPrimitiveFactory.Box(r,"Cafe_Terrace",new Vector3(0,.3f,-7.1f),new Vector3(13,.3f,3.4f),new Color(.61f,.54f,.42f));
        for(int i=0;i<3;i++)
        {
            MFPrimitiveFactory.Cylinder(r,"Cafe_Umbrella_Pole",new Vector3(-4+i*4,1.65f,-7.1f),new Vector3(.12f,1.35f,.12f),new Color(.2f,.23f,.23f));
            MFPrimitiveFactory.Cylinder(r,"Cafe_Umbrella_Canopy",new Vector3(-4+i*4,2.75f,-7.1f),new Vector3(1.55f,.16f,1.55f),new Color(.79f,.36f,.19f));
            MFPrimitiveFactory.Box(r,"Cafe_Table",new Vector3(-4+i*4,.85f,-7.1f),new Vector3(1.5f,.14f,1.1f),new Color(.31f,.22f,.15f));
        }
    }

    private void Parking(Transform r, Vector3 p)
    {
        MFPrimitiveFactory.Box(r,"Parking_Apron",p,new Vector3(20,.12f,4),new Color(.25f,.28f,.28f));
        for(int i=0;i<6;i++) MFPrimitiveFactory.Box(r,"Parking_Line",p+new Vector3(-8+i*3.1f,.08f,0),new Vector3(.08f,.025f,3.3f),new Color(.9f,.86f,.69f));
    }

    private Transform Root(string n,Vector3 p)
    {
        var g=new GameObject(n);g.transform.SetParent(transform,false);g.transform.localPosition=p;return g.transform;
    }
}
