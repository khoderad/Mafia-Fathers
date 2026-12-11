using UnityEngine;

/// <summary>Stage 24: layered tree canopies, planted medians and pocket gardens.</summary>
public sealed class MFGreeneryUpgrade : MonoBehaviour
{
    public void Generate()
    {
        for(int i=0;i<14;i++)
        {
            float x=17+(i%7)*34;
            float z=48+(i/7)*185;
            Tree(new Vector3(x,.05f,z),i);
        }
        for(int i=0;i<8;i++)
        {
            float z=62+i*27;
            Median(new Vector3(88,.05f,z));
            Median(new Vector3(171,.05f,z+8));
        }
    }
    private void Tree(Vector3 p,int seed)
    {
        var root=new GameObject("Urban_Tree_Cluster").transform;
        root.SetParent(transform,false);root.localPosition=p;
        MFPrimitiveFactory.Cylinder(root,"Tree_Trunk",new Vector3(0,1.5f,0),new Vector3(.28f,1.5f,.28f),new Color(.3f,.19f,.11f));
        Color leaf=seed%3==0?new Color(.15f,.37f,.19f):seed%3==1?new Color(.22f,.43f,.22f):new Color(.13f,.32f,.2f);
        MFPrimitiveFactory.Sphere(root,"Tree_Canopy_Main",new Vector3(0,3.4f,0),new Vector3(3.3f,3.5f,3.1f),leaf);
        MFPrimitiveFactory.Sphere(root,"Tree_Canopy_Upper",new Vector3(.65f,4.2f,.15f),new Vector3(2.1f,2.1f,2.2f),leaf);
        MFPrimitiveFactory.Box(root,"Tree_Planter",new Vector3(0,.2f,0),new Vector3(2.2f,.4f,2.2f),new Color(.5f,.46f,.37f));
    }
    private void Median(Vector3 p)
    {
        MFPrimitiveFactory.Box(transform,"Road_Median_Planter",p,new Vector3(1.35f,.35f,11.5f),new Color(.48f,.44f,.35f));
        for(int i=0;i<4;i++)
            MFPrimitiveFactory.Sphere(transform,"Median_Shrub",p+new Vector3(0,.75f,-4.2f+i*2.8f),new Vector3(1.5f,1.1f,1.3f),new Color(.17f,.38f,.19f));
    }
}
