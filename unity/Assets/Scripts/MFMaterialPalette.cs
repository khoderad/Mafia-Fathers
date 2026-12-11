using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Shared runtime material palette. Reuses identical materials across procedural
/// city generators to reduce duplicate material instances and draw-state overhead.
/// </summary>
public static class MFMaterialPalette
{
    private static readonly Dictionary<string, Material> Cache = new Dictionary<string, Material>();

    public static Material Get(Color color, float metallic = 0f, float smoothness = 0.28f)
    {
        string key = ColorUtility.ToHtmlStringRGBA(color) + "|" +
                     Mathf.RoundToInt(Mathf.Clamp01(metallic) * 1000f) + "|" +
                     Mathf.RoundToInt(Mathf.Clamp01(smoothness) * 1000f);

        if (Cache.TryGetValue(key, out Material cached) && cached != null)
            return cached;

        Shader shader = Shader.Find("Universal Render Pipeline/Lit");
        if (shader == null) shader = Shader.Find("Standard");
        if (shader == null)
        {
            Debug.LogError("MFMaterialPalette: no compatible Lit or Standard shader was found.");
            return null;
        }

        var material = new Material(shader)
        {
            name = "MF_Shared_" + key,
            color = color,
            enableInstancing = true
        };
        if (material.HasProperty("_Metallic")) material.SetFloat("_Metallic", metallic);
        if (material.HasProperty("_Smoothness")) material.SetFloat("_Smoothness", smoothness);

        Cache[key] = material;
        return material;
    }

    public static void ClearRuntimeCache()
    {
        foreach (var pair in Cache)
        {
            if (pair.Value == null) continue;
            if (Application.isPlaying) Object.Destroy(pair.Value);
            else Object.DestroyImmediate(pair.Value);
        }
        Cache.Clear();
    }
}
