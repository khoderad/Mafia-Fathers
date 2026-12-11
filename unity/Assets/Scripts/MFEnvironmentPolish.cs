using UnityEngine;
using UnityEngine.Rendering;

/// <summary>Stages 26-27 and 30: restrained daylight, ambient fill and a low-cost city reflection probe.</summary>
public sealed class MFEnvironmentPolish : MonoBehaviour
{
    public void Apply()
    {
        RenderSettings.ambientMode=AmbientMode.Trilight;
        RenderSettings.ambientSkyColor=new Color(.58f,.67f,.75f);
        RenderSettings.ambientEquatorColor=new Color(.48f,.53f,.52f);
        RenderSettings.ambientGroundColor=new Color(.27f,.3f,.27f);
        RenderSettings.reflectionIntensity=.62f;
        RenderSettings.defaultReflectionMode=DefaultReflectionMode.Skybox;

        var probeObject=new GameObject("MF_City_Reflection_Probe");
        var probe=probeObject.AddComponent<ReflectionProbe>();
        probe.mode=ReflectionProbeMode.Realtime;
        probe.refreshMode=ReflectionProbeRefreshMode.ViaScripting;
        probe.timeSlicingMode=ReflectionProbeTimeSlicingMode.IndividualFaces;
        probe.resolution=64;
        probe.hdr=false;
        probe.boxProjection=true;
        probe.size=new Vector3(260f,45f,320f);
        probe.center=new Vector3(130f,8f,160f);
        probe.intensity=.55f;
        probe.RenderProbe();

        Debug.Log("MF environment polish applied: tri-light ambient and one 64px city reflection probe.");
    }
}
