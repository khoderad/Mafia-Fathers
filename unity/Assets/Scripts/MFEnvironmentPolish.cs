using UnityEngine;
using UnityEngine.Rendering;

/// <summary>Mobile-friendly ambient lighting and reflection defaults.</summary>
public sealed class MFEnvironmentPolish : MonoBehaviour
{
    public void Apply()
    {
        RenderSettings.ambientMode = AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color(.58f, .67f, .75f);
        RenderSettings.ambientEquatorColor = new Color(.48f, .53f, .52f);
        RenderSettings.ambientGroundColor = new Color(.27f, .3f, .27f);

        // Use the skybox reflection fallback. A realtime city-wide probe adds
        // startup GPU work and memory pressure without helping this blockout.
        RenderSettings.defaultReflectionMode = DefaultReflectionMode.Skybox;
        RenderSettings.reflectionIntensity = .45f;

        Debug.Log("MF environment polish applied: tri-light ambient and low-cost skybox reflections.");
    }
}
