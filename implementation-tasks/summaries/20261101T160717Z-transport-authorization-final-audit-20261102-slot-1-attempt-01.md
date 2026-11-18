# transport-authorization-final-audit-20261102 実行Summary

- Task: transport-authorization-final-audit-20261102
- Worker: slot-1
- Attempt: d441cb76-a7b7-4e31-a123-ccfcc0880044
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T16:07:17.768Z

## 実行結果

現行ソースと指定範囲のテストを照合した。Binding は event・artifact・Git report の書込みまたは enqueue 時に再確認してロックするが、その他の認可情報には初回認可後の競合余地がある。queue 消費は受理済みデータの整合性と一部の状態を確認する一方、全認可情報を再確認しない。要件 8.6 は受信時の最新権限確認を要求するが、認可後に失効が完了した場合や受理済み queue の消費時まで同じ保証を要求するかは、この文言だけでは確定できない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/task-transport.ts: 39c13fc23c933a3012f50a0031cc045ea282e5ee98461d85de0c50f20ced228a。契約の指定値と一致。
- DB・テスト実行: 契約に従い未実行。コーディネーターによる snapshot f901ddefa513 の実 DB transport 7/7、auth 3/3 は外部記録であり、自身の実行結果ではない。

## Findings

- 報告（未検証）: 観察・受信時の認可: requirements/05-local-runner.md:137-143 はメッセージごとに対応関係と最新権限を確認し、切断前の Execution や失効済み Runner からの更新を反映しないことを要求する。src/control-server/runner-transport/task-transport.ts:1882-1940 は credential の状態・期限・失効、session の接続状態と generation、Runner の owner・状態、現在の restore generation を読み取る。同:2047-2105、2186-2293 は Project、Repository、Task、Execution、Claim、Lease、両 Binding、Membership、TASK_EXECUTE permission を照合する。これらの初回確認は通常の読取りであり、同:3377-3419 の各入口で別トランザクションとして完了する。
- 報告（未検証）: 観察・直接書込みと enqueue: event は同:2965-2966、artifact は同:1622-1653、直接 Git report と queue 投入は同:3141-3178、3181-3215 で書込みトランザクションを開始し、同:1674-1690 の repository Runner Binding に FOR SHARE を取得して ALLOWED を確認する。event は Task・Execution を再読込し、identity による重複照合後に event を作成する（同:2982-3038、3080-3104）。artifact は metadata と audit の一致を照合して作成し、Git report は直接 audit を作成する。これらの書込み側では初回の credential、session、Runner、Membership、permission、current generation をまとめて再認可しない。
- 報告（未検証）: 具体的な競合と要件上の未確定点: 例えば event の初回認可が成功して終了した後、Membership の REVOKED 更新が commit し、その後 event 書込みが Binding ロックを取得すると、書込み側には Membership の再読込みがないため event が作成され得る。同様の時間差は artifact と Git report の初回認可後にもある。これは受信時には権限が有効だった操作が失効後に commit する具体的な競合であり、失効を commit 前の全書込みに優先させる保証は確認できない。一方、8.6 の文言だけでは、この既に受信・認可済みの操作にその強い直列化保証が必要と断定できない。結果の影響範囲を確定するには、初回認可と書込みの間に Membership または session 失効を挿入する実 DB テストと、失効の有効時点の仕様確認が必要。
- 報告（未検証）: 観察・Result: 同:2753-2763 は workflow result の永続化トランザクション内で scoped 認可を再実行し、queue marker と処理を Serializable で行う。同:2825-2884 の通常 result も同一 Serializable トランザクションで scoped 再認可、queue marker、result 保存を行い、command-result-authorization.ts:649-755 は session、Runner、両 Binding、Repository、Membership、permission を追加確認する。credential と current generation も scoped 認可で読むが、これらの読取りが明示的にロックされるわけではなく、任意の並行失効が必ず先行するという保証までは示さない。
- 報告（未検証）: 観察・queue 消費: Git report は同:3150-3170 で operation、digest、outcome、actor、Task、Execution、session、generation、受信時刻を保存する。queue-repository.ts:486-547 は payload の型・identity と既存 audit の一致を確認して audit を追加するが、Binding、Membership、credential、session 状態、Runner、permission を再認可しない。受理後に Binding が失効してから消費されても audit が追加され得るが、受理済み report の記録であり、それ自体を 8.6 違反とは断定できない。永続 queue 候補は queue-safety-persistence.ts:306-338 で current restore generation に絞られる。
- 報告（未検証）: 観察・Result queue: queue-repository.ts:623-685 は保存済み result と command の project、operation、Task、Execution、session、generation の identity を照合する。通常 EXECUTION_RESULT は同:687 で終了し、SAFE_STOP は同:687-721 で必要に応じ Lease 解放と checkpoint receipt 保存を行う。waiting-lease-release.ts:565-670 は safe-stop 証拠、Task・Execution・Claim の対応、指定 Lease ID と version を再確認する。これらは受理済み結果の整合性・stale 判定であり、消費時に credential、Membership、permission や Binding を全面再認可する処理ではない。event と artifact の対象経路は直接処理であり、同等の queue 消費経路は確認していない。
- 報告（未検証）: 既存テストの証拠: tests/integration/awop-05-11-c1-task-transport.test.ts:1144-1223 は初回認可直後に repository Binding を失効させ、event、artifact、直接 Git、queued Git を拒否し副作用がないことを検査する。同:1246-1333 は event 書込みの Binding ロック中に revoke が待機することを検査する。同:1020-1045 は受信前に LEFT／REVOKED となった Membership の event を拒否する。これらは Membership 等の初回認可後の失効や、enqueue 成功後の失効と消費を検証するものではない。Binding の失効直列化は確認されたコード経路とテストの範囲に限定する。
- 報告（未検証）: 未完了の依頼済み guard 整理: task-transport.ts:2107-2118 の workflow replay、waiting safe-stop、cancel safe-stop と同:2124-2143 の event 判定には、message kind と Task／Execution 状態など独立した入力を結合した条件が残る。段階化する場合は、特に workflow replay の非同期照会が result かつ対象 Task 状態のときだけ実行される順序、および event payload 正規化の実行条件を維持する必要がある。同:2159-2171、2180-2184 の状態例外と Lease 選択は意味のある複合状態であり、機械的な分割は勧めない。前回指摘の projectId／repositoryId guard は現行の同:1681-1682 で分離済み。

## Follow-up

- 失効の commit が既に受信・認可済みの書込みや queue 消費に優先すべきかを要件・正式判断で確認する。優先が必要なら、初回認可後の Membership/session 失効と、enqueue 後の Binding 失効を再現する実 DB テストを設計する。
- 依頼済みの独立フィールド guard 整理を進める場合は、task-transport.ts:2107-2143 の短絡順序を維持して変更を検証する。
