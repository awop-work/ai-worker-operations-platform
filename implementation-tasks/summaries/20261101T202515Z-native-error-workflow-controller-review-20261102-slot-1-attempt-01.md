# native-error-workflow-controller-review-20261102 実行Summary

- Task: native-error-workflow-controller-review-20261102
- Worker: slot-1
- Attempt: 0fe7b752-a3b7-41e0-8584-5c51df6bb9b7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T20:25:15.349Z

## 実行結果

4対象ファイルのSHA-256は指定値と一致した。主要な生成元と直接の本番呼び出し先を追跡したが、汎用エラー処理と要件の全経路を照合しきれていないため、メタデータを除いた直接の組み込みErrorへの安全な置換は確定できない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/workflow/{active-controller,blocker-contract,blocker-recovery,child-task-proposal}.ts: 4ファイルとも契約に指定されたハッシュと一致。テストは契約に従い未実行。
- rgによる対象シンボル、呼び出し先、エラーメタデータの読み取り専用調査: 直接参照と主要な本番catchを確認。srcとtestsには汎用メタデータ参照が多数あり、全件の到達可能性確認は未完了。

## Findings

- 報告（未検証）: 観測: src/shared/error-family.ts:3 は生成したErrorにnameを設定し、WeakSetで発行元のidentityを判定する。4ファミリーはいずれも独自クラスではなく、組み込みErrorにcode等を付与している。対象の生成箇所はcauseを設定しない。
- 報告（未検証）: Active Controller: src/control-server/workflow/active-controller.ts:69,98 で入力不正、ロック取得不能、既存所有者を異なるcodeと固定messageで送出する。DBや接続の詳細は公開しない。直接の本番呼び出し元 src/control-server/workflow/controller-restart-reconciliation.ts:509 は全例外を捕捉し、元のcode、name、identity、causeを読まずに永続化エラーへ変換する。したがってこの経路では固定messageのErrorへの簡素化が候補だが、exportされたAPIと他の汎用経路を含む安全性は未確定。tests/unit/awop-04-02-D0-active-controller-execution.test.ts:203 と tests/integration/awop-04-02-D0-active-controller-execution.test.ts:59 はidentityとcodeを検査し、後者は実際の競合時に処理が進まないことも検証する。tests/unit/awop-04-workflow-error-mapping.test.ts:11 は名前とメッセージの対応を検査する。
- 報告（未検証）: Blocker Contract: src/control-server/workflow/blocker-contract.ts:124,188 の入力検証は固定message、INVALID_INPUT、fieldを持つErrorを送出する。src/control-server/workflow/blocker-recovery.ts:308,622 はcreateBlockerを呼び、契約エラーをそのまま伝播しうる。検索した範囲では本番の直接的なfamily guard消費は見つからなかった。tests/unit/awop-07-08-c0-blocker-contract.test.ts:154 以降はguardとfieldを検査する。fieldとidentityのアサーションは実装上の診断情報を確認する一方、不正な解除条件を拒否する検証自体は維持が必要。
- 報告（未検証）: Blocker Recovery: src/control-server/workflow/blocker-recovery.ts:54,191 は入力不正に固定message、code、fieldを付ける。対象関数のsrc内の直接利用として確認できたのは同モジュール内の別名・内部呼び出しであり、tests/unit/awop-07-08-c0-blocker-contract.test.ts:130 は不正なnowに対するguardとfieldを検査する。tests/integration/awop-07-08-c1-automatic-recovery.test.ts は回復判断を検査する。要件 requirements/07-conflict-and-gates.md:266 は機械的に検証可能なBlockerに自動回復を限定しているため、例外の表現を変える場合も拒否と待機の挙動を保つ必要がある。
- 報告（未検証）: Child Task Proposal: src/control-server/workflow/child-task-proposal.ts:60,77,231 は失敗種別ごとのmessage、code、fieldを生成する。src/control-server/request/supervisor/worker-task-proposal/child-task-replan-production-state.ts:1105 は例外を再送出し、同ディレクトリのchild-task-replan-production-composition.ts:250,269,369 はこのfamilyを特別扱いせず、汎用の永続化エラーcodeと元のError.messageをREJECTEDのreasonに使う。従ってmessageは現在の本番結果に必要であり、単一の汎用messageへの置換は挙動を変える。code型が結果unionに含まれることだけでは、そのcodeが実際に返る証拠にならない。tests/unit/awop-07-10-c0-child-task-proposal-create.test.ts:133 はguardと複数の個別codeを検査する。
- 報告（未検証）: 提案: 直接参照の調査からは、Blocker ContractとBlocker Recoveryのcode、field、family identity、name、およびActive Controllerのcode、family identity、nameが簡素化候補となる。ただし現時点ではテスト変更を伴う候補であり、安全な置換として確定しない。Child Task Proposalは少なくとも各失敗のmessageを保持する必要がある。いずれも検証箇所、例外送出、トランザクション、ロック、認可、fail-closedの制御フローは維持する。
- 報告（未検証）: 未解決: 汎用のcode、field、name、identity、cause、message、stack消費者について、全src・testsから対象エラーへの到達可能性を網羅できていない。Controller再起動の上流診断経路、Child Task Proposalの全再実行・トランザクション経路、protocolおよび該当する要件・正式受入条件の完全な照合も未完了。対象外の仮想的な外部利用は事実として扱っていない。

## Follow-up

- 残る汎用エラー処理と本番呼び出し経路を追跡し、各メタデータの除去が観測可能な結果を変えないことを確認する。
- 該当要件と正式受入条件を照合したうえで、既存テストの診断形式の検査と、競合・認可・安全停止の振る舞いの検査を分けて評価する。
