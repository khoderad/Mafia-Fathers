using UnityEngine;

/// <summary>
/// Reference-led industrial landmark for Mafia Fathers.
/// Generates a complete, multi-sided 3D workshop with a segmented arched roof,
/// brick facade, loading bay, roof machinery, chimneys and animated smoke.
/// </summary>
public sealed class MFIndustrialWorkshop : MonoBehaviour
{
    [ContextMenu("Generate Industrial Workshop")]
    public void Generate()
    {
        for (int i = transform.childCount - 1; i >= 0; i--)
            DestroyImmediate(transform.GetChild(i).gameObject);

        var brick = Mat(new Color(.58f,.23f,.16f));
        var brickLight = Mat(new Color(.72f,.34f,.23f));
        var blue = Mat(new Color(.12f,.31f,.68f), .18f, .55f);
        var blueLight = Mat(new Color(.25f,.48f,.82f), .12f, .5f);
        var concrete = Mat(new Color(.48f,.51f,.52f), .12f, .35f);
        var dark = Mat(new Color(.12f,.16f,.2f));
        var glass = Mat(new Color(.08f,.42f,.58f), .25f, .72f);
        var gold = Mat(new Color(1f,.62f,.08f), .28f, .42f);
        var cream = Mat(new Color(.83f,.78f,.65f));
        var green = Mat(new Color(.18f,.43f,.18f));
        var yellow = Mat(new Color(1f,.68f,.08f));
        var silver = Mat(new Color(.58f,.64f,.68f), .72f, .65f);

        Box("Raised concrete plinth", new Vector3(0,.45f,0), new Vector3(17,.9f,13), concrete);
        Box("Main brick workshop", new Vector3(0,4.1f,0), new Vector3(15,7.2f,11), brick);
        Box("Front brick lintel", new Vector3(0,7.25f,-5.58f), new Vector3(15.2f,.38f,.35f), brickLight);
        Box("Rear upper wall", new Vector3(0,7.3f,5.45f), new Vector3(14.8f,.45f,.3f), brickLight);

        // Recessed loading bay and illuminated roller door.
        Box("Loading bay dark recess", new Vector3(0,3.15f,-5.58f), new Vector3(6.2f,5.6f,.25f), dark);
        Box("Warm interior", new Vector3(0,3.05f,-5.73f), new Vector3(5.65f,4.95f,.08f), Mat(new Color(.95f,.55f,.16f),0f,.2f));
        for (int i=0;i<9;i++)
            Box("Roller shutter slat", new Vector3(0,.85f+i*.48f,-5.83f), new Vector3(5.25f,.055f,.08f), silver);
        Box("Loading bay left jamb", new Vector3(-3.2f,3.1f,-5.85f), new Vector3(.38f,5.8f,.55f), concrete);
        Box("Loading bay right jamb", new Vector3(3.2f,3.1f,-5.85f), new Vector3(.38f,5.8f,.55f), concrete);
        Box("Hazard header", new Vector3(0,6.12f,-5.88f), new Vector3(6.8f,.62f,.32f), dark);
        for (int i=0;i<10;i++)
        {
            var stripe=Box("Yellow black hazard stripe",new Vector3(-3.0f+i*.66f,6.12f,-6.07f),new Vector3(.34f,.55f,.08f),i%2==0?yellow:cream);
            stripe.transform.localRotation=Quaternion.Euler(0,0,0);
        }

        // Large factory windows, with frames and crossbars.
        Window(-5.1f,3.8f,-5.62f,2.5f,2.25f,glass,cream);
        Window(5.1f,3.8f,-5.62f,2.5f,2.25f,glass,cream);
        Window(-7.58f,3.8f,-1.6f,2.2f,2.1f,glass,cream,true);
        Window(-7.58f,3.8f,2.1f,2.2f,2.1f,glass,cream,true);
        Window(7.58f,3.8f,-1.6f,2.2f,2.1f,glass,cream,true);
        Window(7.58f,3.8f,2.1f,2.2f,2.1f,glass,cream,true);

        // Curved blue roof: custom mesh, plus raised standing-seam ribs.
        CreateArchedRoof(blue);
        for (int i=0;i<=12;i++)
        {
            float x=-7.4f+i*1.23f;
            float y=8.35f+2.0f*Mathf.Sqrt(Mathf.Max(0f,1f-(x/7.5f)*(x/7.5f)));
            var rib=Box("Roof standing seam",new Vector3(x,y,0),new Vector3(.12f,.14f,11.7f),blueLight);
            rib.transform.localRotation=Quaternion.Euler(0,0,-Mathf.Atan2(4f*x,56.25f)*Mathf.Rad2Deg);
        }
        Box("Roof skylight frame",new Vector3(0,9.65f,-1.1f),new Vector3(4.4f,.18f,3.1f),dark);
        for(int i=0;i<4;i++)
            Box("Skylight glass panel",new Vector3(-1.55f+i*1.03f,9.77f,-1.1f),new Vector3(.88f,.08f,2.65f),glass);

        // Roof plant, ventilation and two striped chimneys.
        Box("Roof HVAC body",new Vector3(4.7f,8.05f,2.8f),new Vector3(2.4f,1.1f,2.1f),concrete);
        Box("HVAC top grille",new Vector3(4.7f,8.64f,2.8f),new Vector3(1.8f,.08f,1.55f),dark);
        for(int i=0;i<2;i++)
        {
            float x=-4.4f+i*1.55f;
            Cylinder("Chimney stack",new Vector3(x,10.1f,2.7f),.62f,3.8f,concrete);
            Cylinder("Chimney red band",new Vector3(x,10.55f,2.7f),.64f,.75f,Mat(new Color(.72f,.16f,.1f)));
            Cylinder("Chimney white band",new Vector3(x,9.75f,2.7f),.65f,.62f,cream);
            Cylinder("Chimney lip",new Vector3(x,12.05f,2.7f),.78f,.25f,dark);
            Smoke(new Vector3(x,12.2f,2.7f));
        }

        // Iconic tool badge and sign above the loading entrance.
        Box("Workshop badge backing",new Vector3(0,8.0f,-5.72f),new Vector3(3.4f,2.15f,.42f),gold);
        Box("Badge inset",new Vector3(0,8.0f,-5.96f),new Vector3(2.9f,1.7f,.08f),yellow);
        Box("Crossed tool handle A",new Vector3(-.15f,8.0f,-6.08f),new Vector3(.24f,1.65f,.12f),dark).transform.localRotation=Quaternion.Euler(0,0,43);
        Box("Crossed tool handle B",new Vector3(.15f,8.0f,-6.09f),new Vector3(.24f,1.65f,.12f),dark).transform.localRotation=Quaternion.Euler(0,0,-43);
        Box("Sign support",new Vector3(0,6.95f,-5.9f),new Vector3(4.8f,.18f,.25f),concrete);

        // Exterior service pipework and utility boxes.
        Pipe(new Vector3(-6.9f,2.5f,-5.9f),new Vector3(-6.9f,5.8f,-5.9f),silver);
        Pipe(new Vector3(-6.9f,5.8f,-5.9f),new Vector3(-5.9f,6.8f,-5.9f),silver);
        Pipe(new Vector3(-5.9f,1.1f,-5.9f),new Vector3(-5.9f,3.1f,-5.9f),silver);
        Box("Electrical control cabinet",new Vector3(6.3f,1.45f,-5.95f),new Vector3(1.15f,1.7f,.55f),blue);
        Box("Cabinet warning panel",new Vector3(6.3f,1.55f,-6.25f),new Vector3(.55f,.62f,.08f),yellow);
        Box("Side service door",new Vector3(7.62f,1.8f,4.0f),new Vector3(.16f,2.8f,1.6f),dark);

        // Loading yard, crates, pallets and compact forklift.
        Box("Loading apron",new Vector3(0,.08f,-8.2f),new Vector3(18,.16f,3.8f),concrete);
        for(int i=0;i<3;i++) Box("Pallet",new Vector3(-5.3f+i*1.25f,.22f,-8.2f),new Vector3(1.0f,.22f,.9f),Mat(new Color(.42f,.27f,.13f)));
        Crate(new Vector3(-5.3f,.85f,-8.2f),yellow);
        Crate(new Vector3(-4.25f,.85f,-8.2f),Mat(new Color(.75f,.43f,.12f)));
        Crate(new Vector3(5.2f,.75f,-8.1f),yellow);
        Box("Forklift chassis",new Vector3(2.4f,.75f,-8.0f),new Vector3(2.0f,.65f,1.2f),yellow);
        Box("Forklift cabin",new Vector3(2.85f,1.65f,-8.0f),new Vector3(.85f,1.2f,1.05f),dark);
        Box("Forklift mast",new Vector3(1.35f,1.65f,-8.0f),new Vector3(.16f,2.3f,.18f),silver);
        Box("Forklift fork",new Vector3(1.0f,.35f,-8.0f),new Vector3(1.2f,.12f,.22f),silver);
        for(int i=0;i<4;i++) Cylinder("Forklift wheel",new Vector3(1.7f+(i%2)*1.35f,.45f,-8.0f+(i<2?-.68f:.68f)),.38f,.22f,dark,true);

        // Tiled sidewalk, low planting and perimeter lamps.
        Box("Front sidewalk",new Vector3(0,.12f,-6.35f),new Vector3(18,.22f,1.5f),cream);
        for(int i=0;i<12;i++) Box("Paving joint",new Vector3(-8.2f+i*1.49f,.245f,-6.35f),new Vector3(.035f,.015f,1.42f),concrete);
        Planter(new Vector3(-8.4f,.45f,-7.2f),green);
        Planter(new Vector3(8.4f,.45f,-7.2f),green);
        Lamp(new Vector3(8.2f,.2f,-8.6f),gold,cream);
    }

    private Material Mat(Color c,float metallic=0f,float smooth=.3f)
    {
        Shader s=Shader.Find("Universal Render Pipeline/Lit");
        if(s==null)s=Shader.Find("Standard");
        var m=new Material(s); m.color=c;
        if(m.HasProperty("_Metallic"))m.SetFloat("_Metallic",metallic);
        if(m.HasProperty("_Smoothness"))m.SetFloat("_Smoothness",smooth);
        return m;
    }
    private GameObject Box(string n,Vector3 p,Vector3 s,Material m)
    {
        var g=GameObject.CreatePrimitive(PrimitiveType.Cube); g.name=n; g.transform.SetParent(transform,false);
        g.transform.localPosition=p; g.transform.localScale=s; g.GetComponent<Renderer>().sharedMaterial=m;
        var col=g.GetComponent<Collider>(); if(col)DestroyImmediate(col); return g;
    }
    private void Cylinder(string n,Vector3 p,float radius,float height,Material m,bool horizontal=false)
    {
        var g=GameObject.CreatePrimitive(PrimitiveType.Cylinder); g.name=n; g.transform.SetParent(transform,false);
        g.transform.localPosition=p; g.transform.localScale=new Vector3(radius*2,height*.5f,radius*2);
        if(horizontal)g.transform.localRotation=Quaternion.Euler(90,0,0);
        g.GetComponent<Renderer>().sharedMaterial=m; var col=g.GetComponent<Collider>(); if(col)DestroyImmediate(col);
    }
    private void Window(float x,float y,float z,float w,float h,Material glass,Material frame,bool side=false)
    {
        Vector3 center=new Vector3(x,y,z);
        Vector3 size=side?new Vector3(.13f,h,w):new Vector3(w,h,.13f);
        Box("Factory window glass",center,size,glass);
        if(!side)
        {
            Box("Window frame top",center+new Vector3(0,h/2,0),new Vector3(w+.22f,.16f,.22f),frame);
            Box("Window frame bottom",center-new Vector3(0,h/2,0),new Vector3(w+.22f,.16f,.22f),frame);
            Box("Window frame mullion",center,new Vector3(.13f,h,.22f),frame);
        }
        else
        {
            Box("Window side frame top",center+new Vector3(0,h/2,0),new Vector3(.22f,.16f,w+.22f),frame);
            Box("Window side frame bottom",center-new Vector3(0,h/2,0),new Vector3(.22f,.16f,w+.22f),frame);
            Box("Window side mullion",center,new Vector3(.22f,h,.13f),frame);
        }
    }
    private void CreateArchedRoof(Material mat)
    {
        int segments=32; float halfWidth=7.5f, length=11.8f;
        var vertices=new Vector3[(segments+1)*2]; var uv=new Vector2[vertices.Length]; var tris=new int[segments*6];
        for(int i=0;i<=segments;i++)
        {
            float x=-halfWidth+2*halfWidth*i/segments;
            float y=8.25f+2.15f*Mathf.Sqrt(Mathf.Max(0,1-(x*x)/(halfWidth*halfWidth)));
            vertices[i*2]=new Vector3(x,y,-length/2); vertices[i*2+1]=new Vector3(x,y,length/2);
            uv[i*2]=new Vector2((float)i/segments,0); uv[i*2+1]=new Vector2((float)i/segments,1);
            if(i<segments){int t=i*6,v=i*2;tris[t]=v;tris[t+1]=v+1;tris[t+2]=v+2;tris[t+3]=v+1;tris[t+4]=v+3;tris[t+5]=v+2;}
        }
        var mesh=new Mesh(); mesh.name="Arched blue workshop roof"; mesh.vertices=vertices; mesh.uv=uv; mesh.triangles=tris; mesh.RecalculateNormals();
        var go=new GameObject("Custom curved roof mesh"); go.transform.SetParent(transform,false);
        go.AddComponent<MeshFilter>().sharedMesh=mesh; go.AddComponent<MeshRenderer>().sharedMaterial=mat;
    }
    private void Pipe(Vector3 a,Vector3 b,Material m)
    {
        Vector3 d=b-a; var g=GameObject.CreatePrimitive(PrimitiveType.Cylinder); g.name="Industrial pipe"; g.transform.SetParent(transform,false);
        g.transform.localPosition=(a+b)*.5f; g.transform.localRotation=Quaternion.FromToRotation(Vector3.up,d.normalized);
        g.transform.localScale=new Vector3(.22f,d.magnitude*.5f,.22f); g.GetComponent<Renderer>().sharedMaterial=m; DestroyImmediate(g.GetComponent<Collider>());
    }
    private void Crate(Vector3 p,Material m)
    {
        Box("Cargo crate",p,new Vector3(.9f,.9f,.9f),m);
        Box("Crate top slat",p+new Vector3(0,.47f,0),new Vector3(.98f,.07f,.98f),Mat(new Color(.88f,.72f,.4f)));
    }
    private void Planter(Vector3 p,Material green)
    {
        Box("Landscape planter",p,new Vector3(1.5f,.5f,1.2f),Mat(new Color(.47f,.43f,.34f)));
        var g=GameObject.CreatePrimitive(PrimitiveType.Sphere);g.name="Shrub";g.transform.SetParent(transform,false);
        g.transform.localPosition=p+Vector3.up*.55f;g.transform.localScale=new Vector3(1.2f,.9f,1.0f);g.GetComponent<Renderer>().sharedMaterial=green;DestroyImmediate(g.GetComponent<Collider>());
    }
    private void Lamp(Vector3 p,Material metal,Material glow)
    {
        var pole=GameObject.CreatePrimitive(PrimitiveType.Cylinder);pole.name="Street lamp pole";pole.transform.SetParent(transform,false);
        pole.transform.localPosition=p+Vector3.up*1.5f;pole.transform.localScale=new Vector3(.12f,1.5f,.12f);pole.GetComponent<Renderer>().sharedMaterial=metal;DestroyImmediate(pole.GetComponent<Collider>());
        Box("Lamp head",p+new Vector3(0,3.05f,0),new Vector3(.65f,.22f,.45f),glow);
    }
    private void Smoke(Vector3 p)
    {
        var go=new GameObject("Animated chimney smoke");go.transform.SetParent(transform,false);go.transform.localPosition=p;
        var ps=go.AddComponent<ParticleSystem>();
        var main=ps.main;main.loop=true;main.startLifetime=4.2f;main.startSpeed=.55f;main.startSize=new ParticleSystem.MinMaxCurve(.25f,.65f);
        main.startColor=new Color(.78f,.8f,.84f,.38f);main.maxParticles=35;main.simulationSpace=ParticleSystemSimulationSpace.Local;
        var emission=ps.emission;emission.rateOverTime=5f;
        var shape=ps.shape;shape.shapeType=ParticleSystemShapeType.Cone;shape.angle=12f;shape.radius=.18f;
        var noise=ps.noise;noise.enabled=true;noise.strength=.28f;noise.frequency=.35f;
        var color=ps.colorOverLifetime;color.enabled=true;
        var gradient=new Gradient();gradient.SetKeys(new[]{new GradientColorKey(new Color(.75f,.78f,.82f),0),new GradientColorKey(new Color(.8f,.82f,.85f),1)},new[]{new GradientAlphaKey(.38f,0),new GradientAlphaKey(.18f,.6f),new GradientAlphaKey(0,1)});
        color.color=gradient;
        ps.Play();
    }
}