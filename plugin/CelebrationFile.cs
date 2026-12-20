using System.IO;

namespace InfoPanel.Algorand;

internal static class CelebrationFile
{
	private static string FilePath => Path.Combine(PluginFiles.Folder(), "algorand-node.celebration.txt");

	public static string Load()
	{
		try
		{
			return File.Exists(FilePath) ? File.ReadAllText(FilePath).Trim() : "";
		}
		catch
		{
			return "";
		}
	}

	public static void Save(string path)
	{
		Directory.CreateDirectory(Path.GetDirectoryName(FilePath));
		File.WriteAllText(FilePath, path);
	}

	public static void Clear()
	{
		try
		{
			if (File.Exists(FilePath))
			{
				File.Delete(FilePath);
			}
		}
		catch
		{
		}
	}
}
