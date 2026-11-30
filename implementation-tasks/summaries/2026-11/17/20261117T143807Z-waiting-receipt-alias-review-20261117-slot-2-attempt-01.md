# waiting-receipt-alias-review-20261117 実行Summary

- Task: waiting-receipt-alias-review-20261117
- Worker: slot-2
- Attempt: c5614c65-c577-4855-b9c4-3d1f0540ca07
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-17T14:38:07.276Z

## 実行結果

指定範囲の現行実装、関連要件、正式Ticket、テストを読み取り専用で照合した。receiptのleaseReleasedは現行の本番呼び出しでは使われないが、公開入力としての振る舞いは変わる。stopの別名は外部Runner入力と永続化済み結果にも関係するため、安全に削除できる別名は確定できなかった。

## 変更Path

- なし

## 検証

- 指定範囲のソース・テスト・要件・Ticketの読取と参照検索: 実施。テスト、DB、サービス、ネットワークへのアクセスは契約に従い実施していない。
- git rev-parse HEAD: control-plane: 033f0e0089d495ad2168a0c0b6e4bc529a412bf8、spec: 0b9e85b8b014617d19b37fe401f7c4ef797123b0、protocol: b552ec4bff78573ee9376e7b67ea06720378d3e0。control-planeには広範な未コミット差分があり、観察はHEAD単体ではなく現行作業ツリーに基づく。対象policyのSHA-256はdb718f9a28abfbc7bdf81ee0aa54f550df71e3e93146a8ea8b8ec36f6edf71b0。

## Findings

- 報告（未検証）: 観察: src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:135、:147、:237では、stop、stopAcknowledgement、safeStopAcknowledgement、safeStopResultをその順に選ぶ。先行する定義済み値が後続値を隠すため、別名の削除は単独入力だけでなく複数指定時の判定も変える。
- 報告（未検証）: 観察: receiptの本番呼び出しはsrc/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:290-330で、同一Transactionで再取得したwaiting.leaseStatusを渡し、leaseReleasedやstop別名を渡さない。policy.ts:434-455ではleaseReleased単独、両方の整合性検査、欠落時HELDを受け付ける。tests/unit/awop-06-06-waiting-lease-release.test.ts:352-433はreceiptでleaseStatusを使う。同ファイル:534-547のleaseReleasedテストは別のheavy-slot判定のもので、receiptの別名利用の証拠ではない。
- 報告（未検証）: 観察: durable releaseの入力型はsrc/control-server/task-assignment/queue/waiting-lease-release.ts:85-100で3つのstop別名を宣言し、:190-193で選択値をidentity付きproofとして検証する。本番bridgeは:670-693でstopAcknowledgementを構築し、:270-335で永続CommandとResultのProject、Execution、Session、Generation等を再照合する。QueueRepositoryの公開メソッドは同repository.ts:1485-1508で入力をそのまま転送する。
- 報告（未検証）: 観察: safeStopCandidateは外部Runner結果にも使われる。src/control-server/runner-transport/task-transport.ts:2402-2434、:2437-2457は入力から停止結果を抽出し、正規化したsafeStopResultをsafeSummaryに保存する。waiting-lease-release.ts:147-167、:564-586は保存済みsummaryを再読取するため、safeStopResultの削除は永続データの解釈に影響し得る。tests/unit/awop-06-09-r4-safety-product-paths.test.ts:14-30はRunner result.stopを検査する。
- 報告（未検証）: 観察: requirements/06-task-assignment.md:82-90とimplementation-tasks/06-task-assignment/tickets/AWOP-06-06.md:21-25、:42-58は完全停止後の枠解放、停止ACK前の保持、Claim・Reservation維持、非競合受領を要求するが、これらの入力別名自体を要求していない。tests/unit/awop-06-06-waiting-lease-release.test.ts:436-463は不正proofと停止前の保持を検査する。
- 報告（未検証）: 提案と限界: receiptのleaseReleasedは内部利用箇所の整理候補だが、公開入力型で明示的に受理され、削除すればその形式の呼び出し結果が変わるため、現時点では振る舞いを保つ削除とは断定できない。safeStopAcknowledgementなど他のstop別名も、同じ選択器が外部入力を扱うため、ソース検索で内部の送信箇所が見つからないことだけでは安全性を証明できない。

## Follow-up

- 未解決: Runner実装は指定読取範囲外であり、外部送信形式の全利用状況は未確認。必要なら対象範囲を明示してRunner送信元と公開契約を確認し、既存永続safeSummaryの形式・移行条件を確認する。
- 未解決: receiptの公開入力を狭めることが許容されるかを利用側と整理する。今回の静的調査のみではシステム全体の受入を証明しない。
