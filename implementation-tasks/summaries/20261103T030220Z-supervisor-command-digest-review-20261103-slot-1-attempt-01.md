# supervisor-command-digest-review-20261103 実行Summary

- Task: supervisor-command-digest-review-20261103
- Worker: slot-1
- Attempt: 5a61e341-0f16-4dcd-b218-c693b8f2cfe0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T03:02:20.810Z

## 実行結果

同じ Operation ID の Supervisor Command 再発行は、payload のプロパティ順序に起因する digest 不一致で拒否される。共通 Envelope の検証・replay 契約を満たすため修正が必要だが、共通 digest アルゴリズムや既存 digest 値の変更は不要であり、影響範囲が広い。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・要件・Ticket・既存テスト調査: 完了。契約の制約に従い、テスト実行、DB・外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測事実: src/control-server/request/supervisor/requester-runner-supervisor-dispatch.ts:295 では commandKind を先頭に置いた payload をハッシュする。一方、同 supervisor/requester-runner-supervisor-contract.ts:1021 と :1036 の factory、および :733 と :747 の parser は projectId から始まる payload を作る。common/operation-identity.ts:186 は JSON.stringify の結果を SHA-256 にかけるため、同じフィールド値でも順序が違えば digest が異なる。CLARIFY と DRAFT の両方に当てはまる。
- 報告（未検証）: 観測事実: 初回 dispatch は生成 Command を Map に保存し、任意の sender にそのまま渡すが、送信前に Command 自体の digest を検証しない（supervisor/requester-runner-supervisor-dispatch.ts:322、:341）。同じ Operation ID の再発行では共通 validator が incoming payload の digest を再計算し、previous の比較より前に不一致を返す（同 :328、protocol/common/operation-identity.ts:143）。既存テスト tests/unit/awop-03-02-requester-runner-supervisor-contract.test.ts:223 は同一入力の拒否と送信回数 1 を明示的に固定している。デフォルトの Operation ID は毎回 randomUUID なので、通常の同じ入力だけで同じ ID が再利用されるとは限らない（dispatch.ts:117、:213、:270）。
- 報告（未検証）: 観測事実: この Supervisor の Command と Project Context は dispatcher インスタンス内の Map にのみ保持され、Result 受入もその Map を参照する（dispatch.ts:216、requester-runner-supervisor.ts:189、requester-runner-supervisor-result-ingress.ts:203、:214）。したがって当該ローカル状態は再起動を越えず、再起動後の Result はこの経路では unknown となる。sender は抽象 Port であり、指定範囲の調査ではこの Supervisor Command の実運用 transport や Runner 側の永続化を特定できなかった。外部送信先にコピーが残らないとは断定できない。
- 報告（未検証）: 観測事実: Runner の汎用 transport は受信 Envelope の payload digest を検証する（runner/src/transport/transport-session.ts:360、:371）。汎用 Operation Journal は保存済み Operation ID の digest と受信 digest を比較する（runner/src/journal/operation-journal.ts:386、:411）。これらが当該 Supervisor sender に接続されている証拠は確認できていないが、共通 digest の変更が既存の永続 identity に影響し得る根拠になる。
- 報告（未検証）: 要件との照合: requirements/05-local-runner.md:143 は同じ指示・結果の再送で重複処理しないことを求める。現状の拒否は重複実行自体を防ぐため、この一文だけから replay 成功義務を断定できない。ただし protocol/common/operation-identity.ts:143 は自己整合する同一 identity を replay と判定し、AWOP-03-02.md:20、:43 は共通 Envelope の利用を指定する。現状は発行した Command 自体が共通 validator に通らず、実装済み replay 分岐にも到達できないため修正が必要。AWOP-03-02.md:33 の明示 AC は Result の重複・異内容・古い世代を対象としており、Command の再送成功を直接規定してはいない。
- 報告（未検証）: 提案: 共通の JSON.stringify／SHA-256 意味論と従来生成 digest を維持し、Supervisor Command の factory と parser が dispatch.ts:298 と同じ commandKind 先頭の順序で payload を構築する。発行 Command の payload を共通 validator で検証し、同じ Operation ID・同内容の再発行は REPLAY、変更内容は拒否、送信は一回であることを CLARIFY／DRAFT の両方で検証する。既存の認可・復元世代・Result replay 検査も維持する。
- 報告（未検証）: 移行上の未解決事項: 修正前に発行された Command は、保持 digest は従来順序の値だが、保持 payload は別順序のため自己不整合である。稼働中インスタンスの既存 Map を含む切替方式と sender の実際の配送先・保存期間を確認する必要がある。同一プロセス内で旧 Map が残る方式なら、既存 identity と内容を検証したうえで、同じ digest に一致する順序へ局所的に再構築するか、処理中 Command の完了・失効後に切り替える。旧 Command を無条件で再送したり、新 digest に書き換えたりしない。プロセス再起動で Map は失われるため、未完了 Result の扱いは別途確認が必要。

## Follow-up

- 実運用の sender wiring、配送先と Command の保存期間、および稼働中インスタンスの切替方法を、許可された範囲で確認する。旧 in-flight Command が存在する場合の扱いを確定してから修正する。
