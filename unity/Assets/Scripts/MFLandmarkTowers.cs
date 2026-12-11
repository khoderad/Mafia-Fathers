using UnityEngine;

/// <summary>Stage 22: skyline landmarks with stepped silhouettes and glass crowns.</summary>
public sealed class MFLandmarkTowers : MonoBehaviour
{
    public void Generate()
    {
        Tower(new Vector3(0,0,0),18,38,new Color(.72f,.75f,.72f),new Color(.08f,.32f,.43f));
        Tower(new Vector3(27,0,0),14,29,new Color(.83f,.76f,.62f),new Color(.09f,.3f,.4f));
        Tower(new Vector3(0,0,27),16,33,new Color(.62f,.68f,.68f),new Color(.08f,.29f,.4f));
    }
    private void Tower(Vector3 p,float width,float height,Color facade,Color glass)
    {
        var root=new GameObject("Skyline_Landmark_Tower").transform;
        root.SetParent(transform,false);root.localPosition=p;
        MFPrimitiveFactory.Box(root,"Tower_Podium",new Vector3(0,1,0),new Vector3(width+5,2,width*.75f+5),new Color(.22f,.27f,.29f));
        MFPrimitiveFactory.Box(root,"Tower_Core",new Vector3(0,height*.5f+2,0),new Vector3(width,height,width*.75f),facade);
        MFPrimitiveFactory.Box(root,"Tower_Glass_Front",new Vector3(0,height*.5f+2,-width*.375f-.08f),new Vector3(width*.78f,height*.9f,.16f),glass,.25f,.76f);
        MFPrimitiveFactory.Box(root,"Tower_Crown",new Vector3(0,height+2.7f,0),new Vector3(width+1,.9f,width*.75f+1),new Color(.15f,.22f,.26f));
        for(int i=0;i<5;i++)
        {
            float x=-width*.38f+i*width*.19f;
            MFPrimitiveFactory.Box(root,"Tower_Vertical_Fin",new Vector3(x,height*.5f+2,-width*.375f-.2f),new Vector3(.22f,height*.92f,.25f),new Color(.84f,.78f,.65f),.18f,.45f);
        }
        int floors=Mathf.Max(6,Mathf.RoundToInt(height/3.2f));
        for(int f=1;f<floors;f++)
            MFPrimitiveFactory.Box(root,"Tower_Floor_Band",new Vector3(0,2+f*height/floors,-width*.375f-.18f),new Vector3(width*.82f,.12f,.22f),new Color(.83f,.79f,.69f));
        MFPrimitiveFactory.Box(root,"Tower_Rooftop_Core",new Vector3(0,height+3.6f,0),new Vector3(width*.3f,1.8f,width*.28f),facade);
    }
}
