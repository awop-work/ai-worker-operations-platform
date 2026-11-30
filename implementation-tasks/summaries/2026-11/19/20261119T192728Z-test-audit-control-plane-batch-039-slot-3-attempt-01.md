# test-audit-control-plane-batch-039 実行Summary

- Task: test-audit-control-plane-batch-039
- Worker: slot-3
- Attempt: 170532a2-0d61-4833-a165-afec37e356c5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:27:28.454Z

## 実行結果

静的調査で7ファイルの18宣言・18登録ケースを確認。暫定分類はA 9、D 8、U 1、B/C/E/F 0。ケース生成ループはなく、テスト内ループは複数入力を1ケースで検証する。Aは重要な境界に基づく暫定判断で、全代替テストとの一意性照合が未完了のため監査全体はpartial。Dは現行CIでの未実行を示し、価値がないという意味ではない。テスト実行・外部接続・変更は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、CI workflow、DB gate action、compiled test discovery、tsconfig、対応正式Ticket: 実行せずソースを確認。18宣言・18ケース。対象ケースの動的登録なし。Aの代替テスト比較と実HEAD検証は未完了。

## Findings

- 報告（未検証）: CI根拠: package.json:43-45,52 はregularでDB gate登録を除外し、.github/workflows/ci.yml:33-39 はDB opt-inを0にする。workflow_dispatch時のproduct gateは .github/workflows/ci.yml:158-199、.github/actions/run-product-database-gates/action.yml:104-124,134-139 にC11/C13/C16/C34を登録し、.github/actions/run-database-gate/action.yml:31-35 がopt-inを1にする。PRでは対象専用product gateは実行されない。成功の実績は静的検査からは判断できない。
- 報告（未検証）: D対象8件のCI根拠: .github配下のgate指定にC32、C33-D0、C33-D3 migrationのファイル名は見当たらない。C32は tsconfig.control-plane-tests.json:105 でコンパイルされるが、通常CIのopt-in=0では tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:768-774,818-820 等によりskip。C33-D0のフラットなファイルは同tsconfig:38-141のincludeに明示登録も該当globもなく、gate指定もない。C33-D3 migrationは同:141のネストglob対象だがDBなしでskip（tests/integration/awop-09-19-c33-d3/migration.test.ts:224-227）。ローカルで明示実行可能なこととCIで未実行なことは別。
- 報告（未検証）: tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:745 — A: active-execution障害をトランザクション内書き込み後に注入し、設定versionが元のまま、remote呼出しなしであることを検証する実DB rollback。
- 報告（未検証）: tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:781 — A: 保存された自動設定、3操作のcommand、Runner envelope、manual replay、認可拒否、project越境、stale snapshot、設定取得障害、未完了先行操作を1ケースで検証。複数の境界を含むため分割や削減をこの分類だけから推奨しない。
- 報告（未検証）: tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:1284 — A: DB queueの並行claimが1件のみ成功し、result再送がDUPLICATEで、保存状態・session・result IDが一致する。
- 報告（未検証）: tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:1355 — A: result後のWAITING continuationがDBに残り、resumeで再処理・handled日時が保存される回復経路。
- 報告（未検証）: tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:70 — U: DB opt-in時に専用DB設定の妥当性をassertする環境guard。製品契約ではなくA〜Fのどれに置くべきか不明。無効な設定を見逃さない点は価値がある。
- 報告（未検証）: tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:78 — A: 同一Projectの別requester、別Project、空結果、withdrawn/approved除外、queryのrequester偽装を無視したSession user範囲、およびprivate payload非露出をDB/APIで確認。:136-151の4状態 REQUEST_INTAKE、CLARIFYING、CONTRACT_DRAFT、AWAITING_REQUESTER_APPROVAL はfixtureループであり、生成ケースではない。
- 報告（未検証）: tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:466 — A: 実DBのmember情報とpending invite metadataの公開projection、tokenHash/confirmationCode非露出を検証。
- 報告（未検証）: tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:539 — A: MemberとViewerそれぞれでmembership/invite readを403拒否。:550のactorループは2入力×2 endpointのassertであり、2件の登録テストではない。タイトルの『persistence access前』については直接のアクセス回数assertをこのケースで確認していない。
- 報告（未検証）: tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:572 — A: cross-project selectorで両endpointを拒否し、別の許可済みprojectで空invite一覧を返す。
- 報告（未検証）: tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:818 — D、価値面は暫定A: DB上の複数rowからbrowser finalizer stateを投影し、状態・version・各操作を確認。
- 報告（未検証）: tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:861 — D、価値面は暫定A: 非担当者403とstale snapshotによる操作不可・409、および外部Git呼出しなし。
- 報告（未検証）: tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:910 — D、価値面は暫定A: 後段からの開始拒否、最初の未完了stageからの再開、完了後再要求と無効checkpointの拒否。
- 報告（未検証）: tests/integration/awop-09-19-c32-task-finalizer-browser-contract.test.ts:968 — D、価値面は暫定A: SAFE_STOPPED、結果safe-stopped、不正version、不整合PR番号、別task IDの5状態でTaskとDashboard双方のreadが200かつPR非表示。これらは1登録ケース内の逐次検証。
- 報告（未検証）: tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:277 — D、価値面は暫定A: DB bindingの認可、解析開始・一度だけのdelegate、replay、revoke・version conflict、別scopeとstale/closed sessionの拒否。
- 報告（未検証）: tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:466 — D、価値面は暫定A: initial-analysis replayとreplacementについて実DB保存およびcommandのRepository Runner Binding ID対応を確認。正式要件は spec側 implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C33-D3-initial-analysis-binding-control-command.md:27-37。
- 報告（未検証）: tests/integration/awop-09-19-c33-d0-repository-runner-binding.test.ts:658 — D、価値面は暫定A: restore generation更新前のRunner principal許可と更新後の拒否をDB経由で検証。
- 報告（未検証）: tests/integration/awop-09-19-c33-d3/migration.test.ts:224 — D、価値面は暫定A: migration 53後にlegacy analysis行を保存し、binding IDを推測せずNULLとし、column nullableとmigration記録を検証。永続データ互換性のためFとは判定しない。
- 報告（未検証）: tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts:411 — A: production composition経由の未割当projection、旧担当者の判断拒否、再割当、新担当者表示、stale version 409、auditを検証。対応要件は spec側 implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C34-human-gate-unassigned-projection.md:24-42。
- 報告（未検証）: 基準commitは依頼で提示された926772ffe2e8b13644de942190671860012db6c7。実HEADまたは差分は利用可能な読取ツールでは独立検証していないため、一致を断定しない。

## Follow-up

- Aの一意性を確定するため、対応unit/integrationの代替テストと入力・観測結果・故障条件を照合する。B/Eは具体的な代替を確認するまで採用しない。
- C32/C33の現行CI未実行を確認したうえで、必要なDB gateへの登録可否を別途検討する。CIを変更した、またはテストに合格したという意味ではない。
