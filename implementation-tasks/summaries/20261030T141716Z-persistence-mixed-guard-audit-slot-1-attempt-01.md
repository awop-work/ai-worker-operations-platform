# persistence-mixed-guard-audit 実行Summary

- Task: persistence-mixed-guard-audit
- Worker: slot-1
- Attempt: b1252686-b60a-46b5-86b7-04d783017c9c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-30T14:17:16.098Z

## 実行結果

優先領域の差分を部分レビューし、分割後も独立した判断が混在する保守性上の候補を2件確認した。挙動の不具合とは断定していない。差分全体のレビューは未完了。ソース変更はない。

## 変更Path

- なし

## 検証

- git diff --name-only -- src/control-server/persistence および優先対象の git diff: 読み取りのみ実施。差分は多数のファイルに及び、出力の一部は切り詰められた。
- テスト・DB検証: タスク制約に従い未実行。

## Findings

- 報告（未検証）: 【部分的な分割】src/control-server/persistence/command-outbox/command-replay-identity.ts:145 の sameCommandResultReceiptIdentity は、resultId・projectId・commandId・operationId・executionId・runnerSessionId の識別と、restoreGeneration、payloadDigest、resultStatus、resultSequence の一致を一つの「identity」として扱う。src/control-server/persistence/command-outbox/command-result-repository-support.ts:223 の matchesCreate は safeSummary だけを外側に分けており、受領対象の識別、世代、内容・結果状態はそれぞれ変更理由が異なる。提案は、既存の比較順を維持しながら判断の意味ごとに分けること。元の matchesCreate にあった比較を移動した差分であり、新たな動作不良の指摘ではない。safeSummary の stableJson は前段が一致した場合だけ評価される短絡を維持し、重複受領時の同一・競合結果と例外を確認する必要がある。
- 報告（未検証）: 【部分的な分割】src/control-server/persistence/command-outbox/command-outbox-repository-mapping.ts:235 の mapRow は、状態と時刻の条件を別 guard に分けた一方、sentAt が createdAt より前かという送信時系列と、acknowledgedAt がある場合に sentAt が存在しその後かという確認時系列を同じ guard に残している。両者は別のイベント間不変条件であり、片方の規則変更時にもう片方まで読み解く必要がある。提案は時系列ごとに分けること。現在と同じ failInvariant、左からの短絡、sentAt が null のとき getTime を呼ばない順序を維持する必要がある。
- 報告（未検証）: 【確認した区別】src/control-server/persistence/command-outbox/command-result-authorization.ts:263 の leaseMatchesExecution と同:395 の releasedLeaseMatchesExecution は、識別・世代・状態・期限を分離している。status と releasedAt の組合せは lease の保持・解放状態を表す一体の判定として扱い、条件数だけを理由に指摘していない。同:535 の Claim 状態と releasedAt も、結果種別ごとの有効状態の組合せとして扱った。
- 報告（未検証）: 【確認した区別】src/control-server/persistence/membership-repository.ts:643 の assertAuthorizedProjectAdmin は識別、admin role、active membership を分離している。同:672 の管理者保護では active 状態、admin role、次の role に応じて count query が条件付きで実行される。これらを単に事前計算すると getter の評価や DB query の条件・順序が変わり得る。
- 報告（未検証）: 【範囲】command-outbox の差分のうち receipt identity、mapping、result authorization と関連呼出し、membership の guard 差分を重点確認した。role-permission、provider-permission、invite、project-context は差分の一部を走査しただけで、全関数の判断は未了。command-outbox 内でも全ファイル・全経路の完全レビューはしていない。それ以外の変更された persistence ファイル、要件文書、テスト、production wiring、不要コードとファイル肥大化の全体評価は未確認。

## Follow-up

- 残りの変更ファイルを同じ基準で継続レビューし、対象要件・既存テストと照合する。
- 候補を修正する場合は、複数条件が同時に失敗する場合の結果、getter・時刻評価回数、条件付き DB query、transaction とエラー優先順位を維持して検証する。
