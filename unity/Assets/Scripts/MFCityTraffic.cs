using UnityEngine;

/// <summary>Stage 23: compact low-poly traffic props; no pedestrians are spawned.</summary>
public sealed class MFCityTraffic : MonoBehaviour
{
    public void Generate()
    {
        Vehicle(new Vector3(82,.05f,74),new Color(.76f,.16f,.12f),false);
        Vehicle(new Vector3(139,.05f,117),new Color(.12f,.32f,.56f),false);
        Vehicle(new Vector3(180,.05f,203),new Color(.82f,.75f,.57f),false);
        Vehicle(new Vector3(115,.05f,246),new Color(.16f,.2f,.22f),true);
        Vehicle(new Vector3(224,.05f,160),new Color(.83f,.75f,.57f),true);
    }
    private void Vehicle(Vector3 p,Color body,bool van)
    {
        var root=new GameObject(van?"City_Van":"City_Car").transform;
        root.SetParent(transform,false);root.localPosition=p;
        float length=van?5.4f:4.2f,width=van?2.1f:1.9f;
        MFPrimitiveFactory.Box(root,"Vehicle_Chassis",new Vector3(0,.65f,0),new Vector3(length,.75f,width),body,.12f,.38f);
        MFPrimitiveFactory.Box(root,"Vehicle_Cabin",new Vector3(-.15f,1.25f,0),new Vector3(length*.52f,.75f,width*.88f),new Color(.08f,.26f,.34f),.25f,.7f);
        MFPrimitiveFactory.Box(root,"Vehicle_Roof",new Vector3(-.15f,1.65f,0),new Vector3(length*.5f,.12f,width*.9f),body);
        for(int side=-1;side<=1;side+=2)
        for(int axle=0;axle<2;axle++)
        {
            var wheel=MFPrimitiveFactory.Cylinder(root,"Vehicle_Wheel",new Vector3(axle==0?-length*.3f:length*.3f,.38f,side*(width*.52f)),new Vector3(.38f,.2f,.38f),new Color(.07f,.08f,.09f));
            wheel.transform.localRotation=Quaternion.Euler(90f,0f,0f);
        }
        MFPrimitiveFactory.Box(root,"Vehicle_Front_Lights",new Vector3(length*.5f,.78f,0),new Vector3(.12f,.22f,width*.55f),new Color(.95f,.85f,.58f));
    }
}
