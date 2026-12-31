import type { Endpoints } from "@octokit/types";

export type Search = Endpoints["GET /search/issues"];
export type Comments =
  Endpoints["GET /repos/{owner}/{repo}/issues/{issue_number}/comments"];
export type Reviews =
  Endpoints["GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews"];
export type Hit = Search["response"]["data"]["items"][number];
export type Comment = Comments["response"]["data"][number];
export type Review = Reviews["response"]["data"][number];
