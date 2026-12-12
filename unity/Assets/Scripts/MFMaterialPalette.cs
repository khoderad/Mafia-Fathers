using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Shared runtime material palette. Uses a serialized Resources material so
/// Unity keeps the URP/Lit shader in Android builds instead of stripping it.
/// </summary>
public static class MFMaterialPalette
{
    private static readonly Dictionary<string, Material> Cache = new Dictionary<string, Material>();
    private static Material template;

    public static Material Get(Color color, float metallic = 0f, float smoothness = 0.28f)
    {
        string key = ColorUtility.ToHtmlStringRGBA(color) + "|" +
                     Mathf.RoundToInt(Mathf.Clamp01(metallic) * 1000f) + "|" +
                     Mathf.RoundToInt(Mathf.Clamp01(smoothness) * 1000f);

        if (Cache.TryGetValue(key, out Material cached) && cached != null)
            return cached;

        if (template == null)
            template = Resources.Load<Material>("MF_URP_Lit");

        if (template == null || template.shader == null)
            throw new System.InvalidOperationException(
                "MFMaterialPalette: Resources/MF_URP_Lit.mat is missing. Refusing to create pink/black city materials.");

        var material = new Material(template)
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
        template = null;
    }
}
