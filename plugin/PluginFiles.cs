using System;
using System.IO;

namespace InfoPanel.Algorand;

internal static class PluginFiles
{
	public static string Folder()
	{
		try
		{
			string text = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "InfoPanel", "plugins");
			Directory.CreateDirectory(text);
			return text;
		}
		catch
		{
			string text2 = Path.Combine(Path.GetTempPath(), "InfoPanel", "plugins");
			try
			{
				Directory.CreateDirectory(text2);
			}
			catch
			{
			}
			return text2;
		}
	}
}
