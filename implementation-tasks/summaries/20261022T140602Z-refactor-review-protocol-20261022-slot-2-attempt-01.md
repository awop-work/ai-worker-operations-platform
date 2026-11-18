# refactor-review-protocol-20261022 実行Summary

- Task: refactor-review-protocol-20261022
- Worker: slot-2
- Attempt: 51891f80-28bf-4f17-82b3-5e49f2a2983d
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-10-22T14:06:02.514Z

## 実行結果

読み取り調査を完了。最小案は登録とFinalizerを各1ファイルへ抽出し、状態・結果契約と既存公開入口を現ファイルに残す構成。変更・ビルド・テスト・外部接続は未実施。

## 変更Path

- なし

## 検証

- git status --short / git rev-parse --short HEAD: HEADはf438ece。未コミット変更は承認済みの.github/workflows/ci.ymlのみ。変更していない。
- sed / cat / rgによる対象全文・import/export・関連テスト・要件の読み取り: runner-api/runner-protocol-contract.ts全4780行、直接関連する6テストファイル全文、ローカル参照グラフ、公開entrypoint、関連要件と共通Skillを確認。
- npm run typecheck / npm test / npm pack --dry-run: 調査契約に従い未実行。以下の検証案は実装後に行うもの。

## Findings

- 報告（未検証）: 【根拠】spec/docs/architecture/system-architecture.md:64はProtocolをBuild-time契約とし、Runtimeへの逆依存を禁止。spec/requirements/05-local-runner.md:46は登録CredentialのBinding、spec/requirements/09-interface-and-artifacts.md:117は操作再送、spec/requirements/13-decisions.md:101はFinalizerの順序と安全条件を定める。今回の整理はこれらの実行責務をProtocolへ追加しない構造変更に限定する。
- 報告（未検証）: 【観察】対象には登録（runner-api/runner-protocol-contract.ts:34）、Availability投影（:201）、Finalizer操作・配送（:215、:784）、初期解析（:1195）、会話（:1653）、CLI受領・通知（:3490）、CLI参照（:4258）がある。状態・結果は契約ごとに意味が異なるため、汎用state/resultモジュールへ集約しない。
- 報告（未検証）: 【最小提案】新規runner-api/runner-registration-contract.tsへ現30–195行の登録型・定数・Error class・parser・private helperを移す。新規runner-api/runner-finalizer-contract.tsへ現208–1184行の操作、claim、delivery、別名exportと全private helperを一括移動する。既存runner-api/runner-protocol-contract.tsは両者を同名再exportし、Availabilityと初期解析・会話・CLI状態／結果契約を維持する。製品Sourceの変更は既存1＋新規2ファイル。package.json、index.ts、runner-api/index.tsの変更は不要。
- 報告（未検証）: 【分割を抑える理由】登録はCredential応答の変更、Finalizerは検証済み対象・Git操作結果・配送Bindingの変更で独立する。残る初期解析、会話、CLIも将来の分割候補だが、今回さらに移す必要はない。特にCLI参照は既存のCLIブランド型とprivate ID/client helperを利用する（:4326、:4542）。ここまで分割するとhelper公開や追加依存が必要になる。command/result別ファイル、汎用validator、追加barrel・class・factoryは作らない。
- 報告（未検証）: 【公開契約と依存】package.json:51、index.ts:7、runner-api/index.ts:13を通じ、legacy subpath・package root・runner-apiの全exportを維持する。登録とFinalizerの新ファイルはcommon/contracts.tsと必要なRunnerSessionIdのtype importだけに依存し、既存集約ファイルをimportしない。initial-analysis-transport.ts:14とtask-decision-answer.ts:24は既存importのまま動作し、逆方向依存がないため循環しない。新subpathやhelper exportを追加しない。
- 報告（未検証）: 【helper所有と不変条件】登録のreadRegistrationRecord、安全な識別子、HTTPS origin、時刻検証は登録側に閉じる。strictFinalizerRecord、identity・target・completion照合、session Binding、serializerはFinalizer側に閉じる。残存契約のhelperは移さない。許容／拒否入力、検証順序、catch範囲、Errorのname/code・class形態、freeze範囲、JSONの生成順序、ブランド型、直接aliasの参照同一性を維持する。例えば登録のrestoreGeneration検証はSharedContractValidationErrorを直接返し得る（:192）；一律のエラー変換を加えない。
- 報告（未検証）: 【Version・Consumer不変条件】package version 0.1.0、Runner API version 1、登録1、Finalizer操作／配送2、初期解析2、会話1、CLI受領／参照1を維持する。Finalizer v1拒否、Draft PR URL必須、legacy会話・承認結果、result-only proposalを維持する（tests/runner-protocol-contract.test.ts:417、:1814）。Consumerの依存pin・移行処理・認可や永続化の所有者を変更しない。
- 報告（未検証）: 【代表経路】正常：PUSH command→parseRunnerFinalizerDeliveryRequest→command/result identity・branch・commit照合→凍結した配送DTO（対象:1040、tests/runner-protocol-contract.test.ts:513）。不正：sessionまたはrestoreGeneration変更をForSessionが拒否（:1061）。再送：一致するFinalizer応答のDUPLICATEを保持（:1144、テスト:538）；会話では同一key・identity・正規化payloadだけreplay、同じkeyの内容変更は拒否（:3225、テスト:1017、:1081）。状態：CLI WORKER_RESULTはpublicStateとworkerStatusを別々に保持し、DECISION_REQUESTはWAITING＋USER_DECISION_REQUIREDに限定（:4119、テスト:1427）。Protocolは正式状態遷移や永続的重複排除を実行しない。
- 報告（未検証）: 【実装後の検証案】既存のtests/runner-protocol-contract.test.ts、boundary-entrypoints.test.ts、remote-cancel-transport.test.ts、task-decision-answer.test.ts、initial-analysis-progress.test.ts、repository-impact-analysis.test.tsを維持する。boundary-entrypoints.test.ts:61は登録exportの存在確認が中心なので、移動前の公開名一覧と3入口の参照同一性、parser/validator aliasを確認する最小の補強が有用。型exportも移動前後で照合する。最終Snapshotでnpm run typecheck、npm test、npm pack --dry-run、git diff --checkを一度実施し、配布される新.js/.d.tsと既存入口の解決を確認する。tsconfig.jsonはtestsを型検査対象に含めないため、既存テスト成功だけを公開型の互換性証明にしない。
- 報告（未検証）: 【構造変更と別問題】静的読解では初期解析resultのanalysisModeは必須fieldだが値を検証せず、initialAnalysisIdentityがINITIALへ設定する（対象:1440、:1521）。そのため不正なmodeも正規化され、ForCommand照合で検出されない経路がある。これは抽出による欠陥ではなく既存の検証漏れ候補。今回修正すると受理挙動が変わるため分離し、仕様確認と再現検証を別途行う。正式Ticket、Runtime Consumerの実装・依存pin・実行時互換性は今回未確認。legacy exportやaliasを不要と判断できる根拠はない。

## Follow-up

- 実装時は上記の構造変更とanalysisMode検証候補を分け、公開export一覧・配布入口・必要なConsumer型互換性のEvidenceを揃える。
