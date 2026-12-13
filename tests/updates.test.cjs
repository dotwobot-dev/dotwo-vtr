const assert = require("node:assert/strict");
const { test } = require("node:test");
const { checkForUpdate, compareVersions, currentVariant, isApprovedDownload } = require("../electron/updates.cjs");

const asset = (version, variant) => ({
  name: `DoTwo-VTR-${version}-${variant}.dmg`,
  browser_download_url: `https://github.com/dotwobot-dev/dotwo-vtr/releases/download/v${version}/DoTwo-VTR-${version}-${variant}.dmg`
});

test("versiones beta, RC y estable se ordenan correctamente", () => {
  assert.ok(compareVersions("0.2.1-beta.2", "0.2.1-beta.1") > 0);
  assert.ok(compareVersions("0.2.1-rc.1", "0.2.1-beta.2") > 0);
  assert.ok(compareVersions("0.2.1", "0.2.1-rc.1") > 0);
  assert.equal(compareVersions("v0.2.1-beta.1", "0.2.1-beta.1"), 0);
});

test("arquitectura y macOS seleccionan la familia correcta", () => {
  assert.equal(currentVariant("arm64", 25), "modern-arm64");
  assert.equal(currentVariant("x64", 21), "modern-x64");
  assert.equal(currentVariant("x64", 17), "legacy-x64");
  assert.equal(currentVariant("x64", 20), "modern-x64");
});

test("solo se ofrece el DMG compatible de una release pública", async () => {
  const version = "0.2.1-beta.2";
  const releases = async () => [{ tag_name: `v${version}`, prerelease: true, draft: false,
    assets: [asset(version, "modern-arm64"), asset(version, "modern-x64"), asset(version, "legacy-x64")] }];
  const result = await checkForUpdate({ currentVersion: "0.2.1-beta.1", includePrerelease: true, releases, variant: "legacy-x64" });
  assert.equal(result.status, "available");
  assert.equal(result.variant, "legacy-x64");
  assert.match(result.url, /legacy-x64\.dmg$/);
  assert.equal((await checkForUpdate({ currentVersion: "0.2.1-beta.1", includePrerelease: false, releases, variant: "legacy-x64" })).status, "current");
});

test("se rechazan descargas fuera del repositorio y assets mal etiquetados", async () => {
  assert.equal(isApprovedDownload("https://evil.example/releases/download/v0.2.1/DoTwo-VTR-0.2.1-modern-arm64.dmg"), false);
  const release = { tag_name: "v0.2.1-beta.2", prerelease: true, draft: false,
    assets: [{ ...asset("0.2.1-beta.2", "modern-arm64"), browser_download_url: asset("0.2.1-beta.3", "modern-arm64").browser_download_url }] };
  assert.equal((await checkForUpdate({ currentVersion: "0.2.1-beta.1", includePrerelease: true,
    releases: async () => [release], variant: "modern-arm64" })).status, "current");
});

for (const [major,variant] of [[17,"legacy-x64"],[18,"legacy-x64"],[19,"modern-x64"],[25,"modern-x64"],[16,null]]) {
 test(`VTR x64 Darwin${major}`,()=>assert.equal(currentVariant("x64",major),variant));
}
test("plataformas desconocidas no ofrecen binarios",()=>assert.equal(currentVariant("ia32",25),null));
test("sin opt-in, beta mal etiquetada tampoco entra en estable",async()=>{
 const v="0.3.0-beta.1";assert.equal((await checkForUpdate({currentVersion:"0.2.0",releases:async()=>[{tag_name:"v"+v,prerelease:false,assets:[asset(v,"modern-arm64")]}],variant:"modern-arm64"})).status,"current");
});
test("draft y canal estable no se mezclan",async()=>{
 const stable="0.3.0",beta="0.4.0-beta.1";
 const list=[{tag_name:"v"+stable,assets:[asset(stable,"modern-x64")]},{tag_name:"v"+beta,prerelease:true,assets:[asset(beta,"modern-x64")]},{tag_name:"v9.0.0",draft:true,assets:[asset("9.0.0","modern-x64")]}];
 assert.equal((await checkForUpdate({currentVersion:"0.2.0",releases:async()=>list,variant:"modern-x64"})).version,stable);
 assert.equal((await checkForUpdate({currentVersion:"0.2.0",includePrerelease:true,releases:async()=>list,variant:"modern-x64"})).version,beta);
});
test("fallo red y respuesta inválida son error, no verde",async()=>{
 for(const releases of [async()=>{throw Error("offline")},async()=>({}),async()=>[null]])assert.equal((await checkForUpdate({currentVersion:"0.2.0",releases,variant:"modern-arm64"})).status,"error");
});
test("URLs con query, puerto, credencial, fragmento o repo ajeno denegadas",()=>{
 const u=asset("0.3.0","modern-arm64").browser_download_url;
 for(const url of [u+"?a=1",u+"#x",u.replace("github.com","github.com:444"),u.replace("https://","https://u@"),u.replace("dotwo-vtr","otro")])assert.equal(isApprovedDownload(url),false,url);
});
test("versión igual/anterior y asset incompleto no se ofrecen",async()=>{
 for(const v of ["0.1.0","0.2.0"])assert.equal((await checkForUpdate({currentVersion:"0.2.0",releases:async()=>[{tag_name:"v"+v,assets:[asset(v,"modern-arm64")]}],variant:"modern-arm64"})).status,"current");
 assert.equal((await checkForUpdate({currentVersion:"0.2.0",releases:async()=>[{tag_name:"v0.3.0",assets:[]}],variant:"modern-arm64"})).status,"current");
});
