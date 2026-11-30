# remaining-mixed-guards-audit 実行Summary

- Task: remaining-mixed-guards-audit
- Worker: slot-1
- Attempt: 2561e0eb-ed32-4105-8e73-bc89378a27f9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-30T13:57:19.575Z

## 実行結果

未コミットの本番差分の一部を読み、部分的に分割された後も独立した判断が混在する箇所を確認した。差分が広範なため、全変更箇所の監査は完了していない。ファイルは変更していない。

## 変更Path

- なし

## 検証

- git diff -- src/control-server と対象ファイルの差分・現行コードの読み取り: Control Server の変更は約372ファイル。対象外の3ファイルを除外し、analysis、authorization、artifact、confirmation-code、task-assignment を中心に部分確認した。
- テスト・型検査: 契約に従い未実行。ネットワーク、ブラウザ、DBも使用していない。

## Findings

- 報告（未検証）: 観察: src/control-server/artifact/artifact-share-ingress.ts:778 の assertStoredArtifact は旧来の一つの大きな条件を分割しているが、801行の `metadata.publicationScope !== prepared.publicationScope || metadata.bodyState !== "ATTACHED"` には公開範囲の一致と本文の保存状態という独立した判断が残る。公開範囲と本文状態の規則を別々に変更する際、同じ拒否理由に埋もれる。提案: この順序のまま二つのガードに分け、同じ invariantCode、try/catch、後続検査の短絡を維持する。あわせて798–799行の contentDigest、mediaType、byteSize もそれぞれ内容の整合性、形式、サイズという別の検査として整理できる。793–794行の型・長さ・digest は本文内容の検証として一体に扱う余地があり、長さだけを理由に分割しない。
- 報告（未検証）: 観察: src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:475 の resumeWaitingTaskInTransaction 内 oldSessionIsClosed は `oldSession === null || oldSession.runnerId !== prepared.runnerId`、480行の newSessionIsConnected は `newSession === null || newSession.runnerSessionId !== prepared.runnerSessionId || newSession.runnerId !== prepared.runnerId` を残す。存在確認と Runner／Session の識別子照合は別の判断であり、周辺では generation と状態が既に分離されている。提案: 各 helper 内で null を先に返し、その後に既存の識別子照合を置く。Promise.all の取得、両 helper の呼出順、最終的な waitingResumeRejected、generation・status の評価順を維持する。
- 報告（未検証）: 区別: 同ファイルの `status === "CLOSED" && closedAt !== null` および `status === "CONNECTED" && closedAt === null` は各セッション状態を表す一体の条件として扱える。状態と日時の組合せを単に構文上の長さで指摘していない。
- 報告（未検証）: 区別: src/control-server/confirmation-code/confirmation-code-lifecycle.ts:485, 501, 680 と src/control-server/authorization/project-authorization.ts:469, 499 にも混在条件はあるが、確認した差分では条件自体は旧コードから維持されており、部分的に分割されたガードとしては数えていない。

## Follow-up

- 残る変更済み本番コードを同じ基準で監査する。特に persistence、runner transport の対象外ファイル、workflow、API route、auth は全体を確認できていない。
- 修正時は既存の関連テストを確認し、短絡評価、例外処理、問い合わせ条件、拒否結果、トランザクションと副作用の順序が維持されることを検証する。
