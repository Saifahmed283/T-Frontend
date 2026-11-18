// @ts-check
import { module } from "@prisma/composer";
import terramorphFrontendService from "./service.mjs";

export default module("t-frontend", ({ provision }) => {
  provision(terramorphFrontendService, { id: "terramorphfrontend" });
});
