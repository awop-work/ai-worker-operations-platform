# transport-acceptance-audit-20261102 実行Summary

- Task: transport-acceptance-audit-20261102
- Worker: slot-1
- Attempt: 99508bb9-12d4-476b-9493-7229f8cde860
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T15:15:06.047Z

## 実行結果

現行ソースの SHA-256 は指定値と一致した。確認した範囲では旧レビューの各候補をそのまま現存する動作不具合とは判定できない。一方、独立した入力・状態を結合した条件が残っている。出力制限によりソースと両テストの全文を確認できなかったため、網羅的な受入判定は未完了。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/task-transport.ts: 9f40aa3f0d4dc9ae9bc5580b875025c82da837b6912706c1c33088bf200b139b。指定された現行 SHA と一致。
- テスト・DB 実行: 契約に従い未実行。コーディネーター記録の integration 7 passed/0 skipped、grouped unit 171 passed/0 skipped は自身の実行結果ではない。

## Findings

- 報告（未検証）: 要対応の保守性: src/control-server/runner-transport/task-transport.ts:1681 は独立した projectId の存在と repositoryId の型を一つの OR 条件で拒否する。lookup 前に個別の guard として分離できる。現在は両値を guard 前に取得しているため、その取得順と同じ rejectIngress を維持する必要がある。
- 報告（未検証）: 要確認の保守性: 同ファイル:2105-2115 の workflow replay、waiting safe-stop、cancel safe-stop の判定は message.kind、Task 状態、Execution 状態など別々の情報源を短絡条件で結合している。各判定を段階化する余地があるが、特に workflow replay の非同期照会が実行される条件と順序を変えてはならない。同ファイル:2124-2141 の event 判定にも同じ注意が必要。
- 報告（未検証）: 維持できる複合条件: 同ファイル:2157-2160 の WAITING/CANCELING 例外と :2161-2169 の executionStateAllowed は、許される状態遷移と replay の選択肢を表す。:2181 の二つの replay は同じ Lease 検索条件を選ぶ代替であり、意味を失う機械的な分割は不要。:1688 の件数と status は単一 Binding が許可状態であるという一体の判定である。
- 報告（未検証）: 旧候補の現行証拠: CLI receipt は同ファイル:721-743 で固定 client と repositoryId を検証し実行 payload を生成する。CANCEL は :633-642 で action と operation の形を個別に正規化する。診断は :317-332 で transport error を REJECTED とし、許可された code に限定する。Git outcome は :3110 付近の status switch で成功・失敗・不明を分岐する。これらの抜粋だけでは旧候補が現存する不具合とは確認できない。
- 報告（未検証）: 状態・routing の現行証拠: :2149-2169 は STARTING、WAITING、CANCELING と replay の例外を明示する。:2570-2609 および :2708-2718 は safe-stop と通常 workflow result を区別する。:2858-2880 は直接処理時に Lease release が成立した場合だけ checkpoint receipt を保存する。queue 側の処理は指定された読取範囲外のため完結性を確認できない。
- 報告（未検証）: Artifact は :1536-1572 で Audit と Metadata の欠落・不一致・一致を分け、:1623-1669 で Binding をロックして作成・再照合する。確認した部分だけでは旧 Artifact 指摘の再現を確認できない。
- 報告（未検証）: Binding の旧失効指摘: :1674-1688 の SELECT FOR SHARE は書込みトランザクション内で対象 Binding を ALLOWED と確認し、event、Artifact、Git の直接・queue 経路から呼ばれる。tests/integration/awop-05-11-c1-task-transport.test.ts:1144 は初回認可後の失効をそれぞれ拒否し副作用がないことを検査し、:1246 は event 書込みのロック中に revoke が待機し、commit 後に失効することを検査する。したがって旧指摘をこれらの経路の現存不具合として扱う根拠はない。
- 報告（未検証）: 認可上の未検証範囲: 指定統合テストの競合検証は event の Binding revoke に限られる。Artifact・Git の並行 revoke、Result・heartbeat、および membership、credential、session、permission の認可後の同時失効について、指定範囲の証拠だけでは同じ直列化保証を結論できない。初回認可後の別トランザクションで Binding 以外を再確認しない経路もあり、その実際の競合影響は未検証であって、ここでは不具合と断定しない。
- 報告（未検証）: requirements/05-local-runner.md の 8.6 はメッセージごとの最新権限確認、失効 Runner・古い Execution の更新拒否、再送の重複防止を要求する。対象テストの抜粋はこの要件の一部を検証するが、全経路・全競合を証明しない。

## Follow-up

- 同じ SHA のソースと指定テストを出力が切れない単位で全文確認し、残る独立フィールドの条件と旧候補を再照合する。
- 必要に応じ、指定範囲を明示的に拡張して queue 消費側、Result 認可・永続化、および Binding 以外の失効競合の実装とテストを確認する。
