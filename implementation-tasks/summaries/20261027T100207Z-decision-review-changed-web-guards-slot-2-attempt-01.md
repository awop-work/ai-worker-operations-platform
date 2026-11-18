# decision-review-changed-web-guards 実行Summary

- Task: decision-review-changed-web-guards
- Worker: slot-2
- Attempt: e2941394-f283-4a8b-bd01-8ff0b10ef492
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-10-27T10:02:07.473Z

## 実行結果

9件すべてを分類した。同一Runner応答の検証規則の重複を1件の根本原因として、該当する2シグナルでFIXと判定した。

## 変更Path

- なし

## 検証

- shasum -a 256 対象5ファイル: すべて指定SHA-256と一致。
- 対象実装、呼び出し元、関連テストおよび要件の読み取り: 読み取り専用で確認。テスト・ビルドは契約に従い実行していない。

## Findings

- 報告（未検証）: {"repository":"web","path":"src/app/current-user/current-user-api.ts","line":94,"currentSha256":"e3b32314cce7b3d52dd4141fbd1ece3f04b82309141c6b2bfdce9cdc0b5f3458","classification":"KEEP","reasoning":"取得・更新応答の各フィールドの値域検証であり、runnerId照合と状態の組合せ検証は別に所有される。tests/current-user/api.test.ts:367は状態の全組合せ、同:428は不正値とID不一致を確認する。条件数だけで分割する必要はない。"}
- 報告（未検証）: {"repository":"web","path":"src/app/current-user/current-user-api.ts","line":336,"currentSha256":"e3b32314cce7b3d52dd4141fbd1ece3f04b82309141c6b2bfdce9cdc0b5f3458","classification":"FIX","reasoning":"同じ /api/projects/{projectId}/settings/runners 応答について、runner-settings-logic.ts:426もstatus・reconnectStatus・projectConnectionの値域と接続状態を別々に検証する。例えば新しいstatusまたはprojectConnection値を契約に追加すると両方の同期変更が必要で、片側だけ拒否するリスクがある。共通のRunner項目パーサーを一つの所有者に置き、両アダプターでそれぞれのエラー型へ変換する。厳格なown property・未知フィールド拒否、CLI省略、接続状態の組合せ、凍結と既存エラーを維持し、tests/current-user/api.test.ts:390とtests/runner-settings/logic.test.ts:284を両入口で確認する。"}
- 報告（未検証）: {"repository":"web","path":"src/app/human-gates/HumanGates.tsx","line":684,"currentSha256":"3df3e7b80cc22576f5dae10170dd2a76cedcb2d47a78746766e61dbcb8c1d8ca","classification":"KEEP","reasoning":"snapshotの不在時のloading/error、空配列、内容表示という表示状態を順に選択する一つの分岐。既存snapshotは読み取り失敗後も保持し、project切替やconflictでは隠す。tests/human-gates/render.integration.test.ts:615、:639、:723がこの境界を扱う。"}
- 報告（未検証）: {"repository":"web","path":"src/app/project-dashboard/project-dashboard.tsx","line":1928,"currentSha256":"b20f14d4da6147e1cff2f41134f90336f648a74966a98adcc0b9fd09dd3c8b3f","classification":"KEEP","reasoning":"成果物一覧が空のときだけlatestArtifactを候補とし、その後canViewで絞る局所的なフォールバック。非空一覧が全件不可視でもlatestへ戻さない挙動をtests/project-dashboard/render.integration.test.tsx:1083、空一覧時を同:1100が確認する。requirements/09-interface-and-artifacts.md:75の存在しない成果物を推測しない条件にも沿う。"}
- 報告（未検証）: {"repository":"web","path":"src/app/project-settings/project-settings.tsx","line":763,"currentSha256":"9105d3480c15deb78e7c1b870fbd5beee24f28cd240e9caa49921c9740b1d109","classification":"KEEP","reasoning":"ダイアログ開始前の操作可能性と現在の画面所有期間を確認する入口ガード。後続のeligibility、snapshot取得、所有権確認は異なる段階の判断で、submit時にも再評価される。tests/project-settings/render.integration.test.ts:1214、:1443、:1474が画面退出・順序逆転・再評価を扱う。requirements/02-project-access.md:127のサーバー認可をこのUIガードが代替するものではない。"}
- 報告（未検証）: {"repository":"web","path":"src/app/project-settings/project-settings.tsx","line":1165,"currentSha256":"9105d3480c15deb78e7c1b870fbd5beee24f28cd240e9caa49921c9740b1d109","classification":"KEEP","reasoning":"現在projectに一致する初期値を優先し、なければ現在ownerの成功応答を使う単一の値選択。続くpublicationは別の更新結果を優先する境界であり、読み込み失敗と再試行も別に表示される。tests/project-settings/render.integration.test.ts:285、:1265に関連経路がある。"}
- 報告（未検証）: {"repository":"web","path":"src/app/project-settings/project-settings.tsx","line":1211,"currentSha256":"9105d3480c15deb78e7c1b870fbd5beee24f28cd240e9caa49921c9740b1d109","classification":"KEEP","reasoning":"自動化設定更新の開始に必要な現在値、所有期間、操作中状態、管理可否、versionを一度に確認する入口ガード。後続のownsPublicationは非同期応答の鮮度を別に検証する。tests/project-settings/render.integration.test.ts:1265付近の更新・再取得と競合経路を維持する必要があり、条件を単に分割する具体的な利益は確認できない。"}
- 報告（未検証）: {"repository":"web","path":"src/app/runner-settings/runner-settings-logic.ts","line":446,"currentSha256":"61f081da11192b5122a2b82cd5790271d697de92e13b39f173aa504d188f55eb","classification":"FIX","reasoning":"current-user/current-user-api.ts:316と同一エンドポイントの同一Runner項目について値域と接続状態を重複検証している。statusやprojectConnectionの契約変更で片方だけが新しい値を拒否するリスクがある。上記シグナルと同じ根本原因として共通Runner項目パーサーへ集約し、各入口のエラー変換、厳格な入力検証、CLI省略および接続状態の組合せを保護する。tests/runner-settings/logic.test.ts:284とtests/current-user/api.test.ts:390を確認する。"}
- 報告（未検証）: {"repository":"web","path":"src/app/runner-settings/runner-settings-logic.ts","line":534,"currentSha256":"61f081da11192b5122a2b82cd5790271d697de92e13b39f173aa504d188f55eb","classification":"KEEP","reasoning":"URL正規化前の生文字列に対し、同一originのDMGリンクという一つの安全境界を検証する。後続では解析後originと、正規化前後のデコード済みpathを別々に検査する必要がある。requirements/05-local-runner.md:34とtests/runner-settings/logic.test.ts:117、:165の安全・不正例が根拠。"}

## Follow-up

- なし
