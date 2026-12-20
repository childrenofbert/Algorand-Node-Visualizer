namespace InfoPanel.Algorand;

internal readonly record struct NodeBuild(int Major, int Minor, int Build)
{
	public string Text => $"{Major}.{Minor}.{Build}";

	public bool IsNewerThan(NodeBuild other)
	{
		if (Major != other.Major)
		{
			return Major > other.Major;
		}
		if (Minor != other.Minor)
		{
			return Minor > other.Minor;
		}
		return Build > other.Build;
	}
}
