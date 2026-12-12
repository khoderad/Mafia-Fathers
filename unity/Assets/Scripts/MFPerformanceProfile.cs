using UnityEngine;

/// <summary>Conservative adaptive quality defaults for mobile city rendering.</summary>
public static class MFPerformanceProfile
{
    public static void Apply()
    {
        int memoryMb = SystemInfo.graphicsMemorySize;
        int tier = memoryMb >= 4096 ? 2 : memoryMb >= 1536 ? 1 : 0;

        QualitySettings.vSyncCount = 0;
        // Unity accepts only 0, 2, 4 or 8 samples; 1 is not a valid AA mode.
        QualitySettings.antiAliasing = tier >= 2 ? 4 : tier == 1 ? 2 : 0;
        QualitySettings.shadows = ShadowQuality.HardOnly;
        QualitySettings.shadowResolution = tier >= 2 ? ShadowResolution.High : ShadowResolution.Medium;
        QualitySettings.shadowDistance = tier >= 2 ? 110f : tier == 1 ? 70f : 40f;
        QualitySettings.shadowCascades = tier >= 2 ? 2 : 1;
        QualitySettings.anisotropicFiltering = tier >= 1
            ? AnisotropicFiltering.Enable
            : AnisotropicFiltering.Disable;
        QualitySettings.lodBias = tier >= 2 ? 1.15f : tier == 1 ? .9f : .7f;
        QualitySettings.maximumLODLevel = 0;
        QualitySettings.streamingMipmapsActive = true;

        // A stable 30 FPS target is preferable to an unmeasured 60 FPS target
        // for this high-object-count procedural prototype.
        Application.targetFrameRate = tier >= 2 ? 45 : 30;

        Debug.Log("MF quality profile applied: " +
                  (tier == 2 ? "High" : tier == 1 ? "Balanced" : "Performance") +
                  " | GPU memory reported: " + memoryMb + " MB");
    }
}
