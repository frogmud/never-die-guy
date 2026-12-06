declare module "virtual:ndg-wiki" {
  const content: import("./types").WikiContent;
  export default content;
}
declare module "virtual:ndg-reader" {
  const content: import("./types").ReaderContent;
  export default content;
}
declare module "virtual:ndg-in-app" {
  const library: import("./in-app").InAppLibrary;
  export default library;
}
declare module "virtual:ndg-workshop-art" {
  const manifest: import("./hosted-art").HostedArtManifest | null;
  export default manifest;
}
