{
  description = "Offline Giky API catalog snapshot review MCP for Linux";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/64ac961a07ffd23b52f06ae9f6e6fc84dad7906e";

  outputs = { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs { inherit system; };
      archive = pkgs.fetchurl {
        url = "https://github.com/shisan12323/giky-api-desktop-catalog-review/releases/download/v0.1.0/giky-catalog-review-0.1.0.mcpb";
        sha256 = "08036225d1f0f95648fcd6479ca9a2b5ff6ba179f2685071ba55e6954b8f07a2";
      };
      node = pkgs.nodejs_22;
      pname = "giky-catalog-review-mcp";
      catalog = pkgs.stdenvNoCC.mkDerivation {
        inherit pname;
        version = "0.1.0";
        src = archive;
        nativeBuildInputs = [ pkgs.unzip pkgs.makeWrapper ];
        strictDeps = true;

        unpackPhase = ''
          runHook preUnpack
          unzip -q "$src" -d bundle
          runHook postUnpack
        '';

        installPhase = ''
          runHook preInstall
          bundleDir="$out/share/${pname}"
          mkdir -p "$bundleDir" "$out/bin"
          cp -R bundle/server bundle/node_modules "$bundleDir/"
          makeWrapper "${node}/bin/node" "$out/bin/${pname}" \
            --add-flags "$bundleDir/server/index.mjs"
          runHook postInstall
        '';

        meta = {
          mainProgram = pname;
          description = "Review two local Giky API catalog snapshots over MCP stdio";
          homepage = "https://gikyapi.com/";
          platforms = [ system ];
        };
      };
    in
    {
      packages.${system}.default = catalog;
      apps.${system}.default = {
        type = "app";
        program = "${catalog}/bin/${pname}";
        meta.description = "Run Giky Catalog Review over MCP stdio with local snapshots";
      };

      checks.${system}.stdio = pkgs.runCommand "giky-catalog-review-stdio" { } ''
        ln -s "${catalog}/share/${pname}/node_modules" node_modules
        cp "${self}/verify.mjs" verify.mjs
        cp "${self}/examples/nix/verify-wrapper.mjs" verify-wrapper.mjs
        cp -R "${self}/fixtures" fixtures
        chmod -R u+w fixtures
        "${node}/bin/node" verify.mjs "${catalog}/share/${pname}" "$PWD/fixtures"
        "${node}/bin/node" verify-wrapper.mjs "${catalog}/bin/${pname}" "$PWD/fixtures"
        touch "$out"
      '';
    };
}
