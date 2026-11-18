# C8の現行検証の対応

- Worker: coordinator
- Outcome: current test evidence mapped; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T16:23:30Z

## 対応

- 現行のPlan操作は `request-plan-control.ts` SHA-256 `e08f4c376e9ace13092b24d54de118d343e9f7bc917cfd6d9c2233fce047a83c`。対象の操作テストとRouteテストは、それぞれ `cb576d5b24944e728a5e65e2354bec39755dfe4593418cae8670a19095b7b2a5`、`9fba9df28b1cc1b0e91fe99d5f198f85bf59f842bb3b5727df921f4ab4dd2014` で、独立レビューが確認した対象ファイルと一致する。
- 現行入力での通常テストでは、両Plan更新の認可identity順序と副作用停止、表示側のidentity順序、承認済み状態のstale拒否、Routeのproject優先・非参加者拒否が成功した。通常テスト全体の内訳と除外・skipは `20261117T160946Z-coordinator-control-post-guards.md` に記録した。
- 同じ現行入力でCritical DB 21ファイル107件が成功した。合成Demoの1ファイルは実行していないため、Critical Gate全体の成功とは扱わない。入力はControl Plane `bc90cdb9ad462af6ada071d50121e0f189eb77db9c01e4323e0fe6d38a2a261f`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。
- 先の独立レビューはコードとテストを読み取り比較しており、実行者ではない。対象Ticketの受入と、これらの局所検証・レビュー報告は別に判断する。
