using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

/// <summary>
/// Stage 28-29: conservative runtime renderer cleanup and distance LOD proxies.
/// LOD proxies are intentionally simple silhouettes for far camera distances.
/// </summary>
public sealed class MFSceneOptimizer : MonoBehaviour
{
    public void Apply()
    {
        var renderers=FindObjectsOfType<MeshRenderer>();
        int adjusted=0;
        foreach(var renderer in renderers)
        {
            if(renderer==null) continue;
            renderer.lightProbeUsage=LightProbeUsage.Off;
            renderer.reflectionProbeUsage=ReflectionProbeUsage.BlendProbes;
            float size=renderer.bounds.size.magnitude;
            if(size<1.1f) renderer.shadowCastingMode=ShadowCastingMode.Off;
            adjusted++;
        }
        AddBuildingLods();
        Debug.Log("MF scene optimization applied to "+adjusted+" mesh renderers. Runtime visual profiling is still required.");
    }

    private void AddBuildingLods()
    {
        var roots=FindObjectsOfType<Transform>();
        foreach(var root in roots)
        {
            if(root==null) continue;
            string n=root.name.ToLowerInvariant();
            bool target=n.StartsWith("commercial_") || n.StartsWith("civic_") ||
                        n.StartsWith("healthcare_") || n.StartsWith("leisure_") ||
                        n.StartsWith("skyline_") || n=="mf_residential_district" ||
                        n=="mf_industrial_workshop_landmark" || n=="mf_building_showcase";
            if(!target) continue;
            if(root.GetComponent<LODGroup>()!=null) continue;
            var full=root.GetComponentsInChildren<Renderer>();
            if(full.Length<2) continue;
            Bounds bounds=full[0].bounds;
            for(int i=1;i<full.Length;i++) bounds.Encapsulate(full[i].bounds);
            var proxy=GameObject.CreatePrimitive(PrimitiveType.Cube);
            proxy.name="MF_LOD_Far_Silhouette";
            proxy.transform.SetParent(root,false);
            proxy.transform.position=bounds.center;
            proxy.transform.localScale=new Vector3(Mathf.Max(2,bounds.size.x*.82f),Mathf.Max(3,bounds.size.y*.78f),Mathf.Max(2,bounds.size.z*.82f));
            var pr=proxy.GetComponent<Renderer>();
            pr.sharedMaterial=MFMaterialPalette.Get(new Color(.48f,.54f,.55f));
            pr.shadowCastingMode=ShadowCastingMode.Off;
            pr.receiveShadows=false;
            var collider=proxy.GetComponent<Collider>(); if(collider!=null) Destroy(collider);
            var all=root.GetComponentsInChildren<Renderer>();
            var lod0=new List<Renderer>(); var lod1=new List<Renderer>();
            foreach(var renderer in all)
            {
                if(renderer==pr) lod1.Add(renderer);
                else lod0.Add(renderer);
            }
            var group=root.gameObject.AddComponent<LODGroup>();
            group.SetLODs(new[]{new LOD(.22f,lod0.ToArray()),new LOD(.055f,lod1.ToArray())});
            group.RecalculateBounds();
        }
    }
}
