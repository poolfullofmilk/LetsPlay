namespace LetsPlay.Desktop.Theming;

public static class PlayerShapes
{
    public static string Of(string shape)
    {
        // Players.ts Draws The Same Ten On The Board
        return shape switch
        {
            "square" => "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"3.5\"/>",
            "triangle" => "<path d=\"M12 3.5 21.5 20H2.5z\"/>",
            "diamond" => "<path d=\"M12 2 22 12 12 22 2 12z\"/>",
            "star" =>
                "<path d=\"M12 2 14.94 8.46 21.99 9.26 16.76 14.05 18.17 20.99 12 17.5 5.83 20.99 7.24 14.05 2.01 9.26 9.06 8.46z\"/>",
            "hexagon" => "<path d=\"M12 2 20.66 7v10L12 22l-8.66-5V7z\"/>",
            "plus" => "<path d=\"M9 3h6v6h6v6h-6v6H9v-6H3V9h6z\"/>",
            "ring" =>
                "<path fill-rule=\"evenodd\" d=\"M12 2.5a9.5 9.5 0 1 0 0 19a9.5 9.5 0 1 0 0-19zM12 6a6 6 0 1 1 0 12a6 6 0 1 1 0-12z\"/>",
            "heart" =>
                "<path d=\"M12 20.74 4.09 12.84A5.58 5.58 0 0 1 12 4.93a5.58 5.58 0 0 1 7.91 7.91z\"/>",
            "moon" => "<path d=\"M21.2 15.92A10 10 0 1 1 12.51 2.01a8.2 8.2 0 0 0 8.69 13.91z\"/>",
            _ => "<circle cx=\"12\" cy=\"12\" r=\"9\"/>",
        };
    }
}
