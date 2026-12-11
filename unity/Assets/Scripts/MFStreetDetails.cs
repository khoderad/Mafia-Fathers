using UnityEngine;

/// <summary>Stage 21: street furniture, lighting, signs, benches and planters.</summary>
public sealed class MFStreetDetails : MonoBehaviour
{
    public void Generate()
    {
        var r=transform;
        for(int i=0;i<8;i++)
        {
            float z=35+i*31;
            StreetLamp(r,new Vector3(91,.1f,z));
            StreetLamp(r,new Vector3(169,.1f,z+10));
            Bench(r,new Vector3(54,.15f,z+4));
            Planter(r,new Vector3(204,.25f,z+3));
            Sign(r,new Vector3(99,.15f,z+7),i);
        }
        BusStop(r,new Vector3(177,.1f,160));
        Fountain(r,new Vector3(48,.15f,95));
    }

    private void StreetLamp(Transform r,Vector3 p)
    {
        MFPrimitiveFactory.Cylinder(r,"Street_Lamp_Pole",p+Vector3.up*2.2f,new Vector3(.12f,2.2f,.12f),new Color(.17f,.2f,.21f));
        MFPrimitiveFactory.Box(r,"Street_Lamp_Arm",p+new Vector3(.55f,4.25f,0),new Vector3(1.15f,.12f,.12f),new Color(.17f,.2f,.21f));
        MFPrimitiveFactory.Sphere(r,"Street_Lamp_Luminaire",p+new Vector3(1.05f,4.2f,0),new Vector3(.65f,.24f,.4f),new Color(.95f,.79f,.48f));
    }
    private void Bench(Transform r,Vector3 p)
    {
        MFPrimitiveFactory.Box(r,"Bench_Seat",p+new Vector3(0,.65f,0),new Vector3(2.4f,.18f,.7f),new Color(.42f,.25f,.13f));
        MFPrimitiveFactory.Box(r,"Bench_Back",p+new Vector3(0,1.15f,.3f),new Vector3(2.4f,.8f,.14f),new Color(.42f,.25f,.13f));
        for(int i=0;i<2;i++) MFPrimitiveFactory.Box(r,"Bench_Leg",p+new Vector3(-.85f+i*1.7f,.32f,0),new Vector3(.16f,.65f,.55f),new Color(.18f,.21f,.22f),.3f,.4f);
    }
    private void Planter(Transform r,Vector3 p)
    {
        MFPrimitiveFactory.Box(r,"Urban_Planter",p,new Vector3(2.1f,.55f,1.7f),new Color(.52f,.47f,.39f));
        MFPrimitiveFactory.Sphere(r,"Planter_Shrub",p+Vector3.up*.62f,new Vector3(1.6f,.8f,1.25f),new Color(.17f,.39f,.2f));
    }
    private void Sign(Transform r,Vector3 p,int n)
    {
        MFPrimitiveFactory.Cylinder(r,"Road_Sign_Post",p+Vector3.up*1.3f,new Vector3(.09f,1.3f,.09f),new Color(.22f,.25f,.25f));
        MFPrimitiveFactory.Box(r,"Road_Sign_Plate",p+new Vector3(0,2.5f,0),new Vector3(1.9f,1.1f,.12f),n%2==0?new Color(.13f,.37f,.29f):new Color(.12f,.29f,.42f));
    }
    private void BusStop(Transform r,Vector3 p)
    {
        MFPrimitiveFactory.Box(r,"Bus_Stop_Base",p+new Vector3(0,.15f,0),new Vector3(7,.3f,2.2f),new Color(.45f,.48f,.46f));
        MFPrimitiveFactory.Box(r,"Bus_Stop_Roof",p+new Vector3(0,3.1f,0),new Vector3(7.2f,.25f,2.5f),new Color(.16f,.22f,.25f));
        for(int i=0;i<3;i++) MFPrimitiveFactory.Box(r,"Bus_Stop_Glass",p+new Vector3(-3+i*3,1.65f,0),new Vector3(.12f,2.7f,2.1f),new Color(.1f,.34f,.42f),.18f,.65f);
        MFPrimitiveFactory.Box(r,"Bus_Stop_Bench",p+new Vector3(0,.8f,-.55f),new Vector3(3.5f,.2f,.6f),new Color(.42f,.26f,.14f));
    }
    private void Fountain(Transform r,Vector3 p)
    {
        MFPrimitiveFactory.Cylinder(r,"Park_Fountain_Basin",p+new Vector3(0,.3f,0),new Vector3(4.8f,.3f,4.8f),new Color(.57f,.62f,.61f));
        MFPrimitiveFactory.Cylinder(r,"Park_Fountain_Water",p+new Vector3(0,.48f,0),new Vector3(3.8f,.08f,3.8f),new Color(.08f,.36f,.49f),.35f,.8f);
        MFPrimitiveFactory.Cylinder(r,"Park_Fountain_Core",p+new Vector3(0,1.2f,0),new Vector3(.55f,.8f,.55f),new Color(.79f,.66f,.46f));
    }
}
