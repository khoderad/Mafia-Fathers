using UnityEngine;

/// <summary>
/// Conservative adaptive quality defaults for mobile city rendering.
/// These settings are runtime-only and can be tuned after device profiling.
/// </summary>
public static class MFPerformanceProfile
{
    public static void Apply()
    {
        int memoryMb = SystemInfo.graphicsMemorySize;
        int tier = memoryMb >= 4096 ? 2 : memoryMb >= 1536 ? 1 : 0;

        QualitySettings.vSyncCount = 0;
        QualitySettings.antiAliasing = tier >= 2 ? 4 : tier == 1 ? 2 : 1;
        QualitySettings.shadows = ShadowQuality.HardOnly;
        QualitySettings.shadowResolution = tier >= 2 ? ShadowResolution.High : ShadowResolution.Medium;
        QualitySettings.shadowDistance = tier >= 2 ? 140f : tier == 1 ? 90f : 55f;
        QualitySettings.shadowCascades = tier >= 2 ? 2 : 1;
        QualitySettings.anisotropicFiltering = tier >= 1
            ? AnisotropicFiltering.Enable
            : AnisotropicFiltering.Disable;
        QualitySettings.lodBias = tier >= 2 ? 1.25f : tier == 1 ? 1f : 0.75f;
        QualitySettings.maximumLODLevel = tier == 0 ? 1 : 0;
        QualitySettings.streamingMipmapsActive = true;
        Application.targetFrameRate = tier >= 1 ? 60 : 30;

        Debug.Log("MF quality profile applied: " +
                  (tier == 2 ? "High" : tier == 1 ? "Balanced" : "Performance") +
                  " | GPU memory reported: " + memoryMb + " MB");
    }
}
