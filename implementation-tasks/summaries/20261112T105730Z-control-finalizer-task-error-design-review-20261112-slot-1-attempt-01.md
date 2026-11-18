# control-finalizer-task-error-design-review-20261112 実行Summary

- Task: control-finalizer-task-error-design-review-20261112
- Worker: slot-1
- Attempt: 6533fce4-047c-42f7-871f-1d3699242094
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-12T10:57:30.655Z

## 実行結果

Task／Automatic の入力エラーを明示的な結果へ置き換える案と、指定範囲内の呼び出し・副作用順序を整理した。範囲外の利用箇所を確認できないため、影響ファイルの完全な列挙は未確定。

## 変更Path

- なし

## 検証

- 指定ファイルの読み取り: 実施。テスト、DB、Git、外部サービスは使用していない。

## Findings

- 報告（未検証）: 観察: finalizer-production-composition.ts:195 の共有パーサー群は Task エラーを発行し、Automatic は同ファイル:1020 で識別済み Task エラーだけを Automatic エラーに変換して field を引き継ぐ。projectContext、taskId、restoreGeneration、operationId、auditEventId、operation、commandInput、mode などの診断がある。Automatic の actorId 検証でも field は actorUserId になる。
- 報告（未検証）: 観察: 同ファイル:611 の identifierFromFactory はファクトリーの例外と不正な生成値の両方を入力エラーに変換する。一方、transaction の未知の例外は原則再送出され、文字列が disabled エラーと一致するだけでは分類されない。copyRecord のプロパティ記述子取得には外側の catch がなく、予期しない例外が伝播し得る。
- 報告（未検証）: 観察: Task は入力・スコープ確認、ID生成、時刻取得の後に transaction 内で settings execution を呼ぶ。Automatic は continuation／時刻／全ステージの ID を準備してから COMMIT、PUSH、DRAFT_PR を各 transaction で順に実行し、disabled、guard refusal、未成功結果で後段を停止する。すでに実行した前段を一つの transaction にまとめ直してはならない。
- 報告（未検証）: 観察: finalizer-settings-execution.ts:446 は commandInput と mode を検証して設定を読み、command を作成する。execute はその後 mode、active execution を確認し safety boundary に進む。設定読取失敗と active execution 不一致は別の既存エラーであり、今回の二つのファミリーと混同しない。
- 報告（未検証）: 観察: route-implementation.ts:258 は Task 入力エラーを 400、設定取得失敗を 503、active execution／その他の例外を 409 にする。field は HTTP 応答に含めない。Browser start は内部 executeTask の例外を捕捉して状態を再読込し、成功すれば現在の view を返す。
- 報告（未検証）: 観察: finalizer-automatic-trigger.ts:269 は永続 Snapshot の取得失敗を SNAPSHOT_UNAVAILABLE、未受理を SNAPSHOT_NOT_ACCEPTED、入力不正を INPUT_INVALID と区別し、照合後に automatic.execute の結果を成功値で包む。現在 automatic.execute の例外はここで捕捉されない。
- 報告（未検証）: 提案: composition 内の共有入力パーサーを field 付きの明示的な成功／入力不正結果にし、Task と Automatic の公開 execute 結果にそれぞれ識別可能な入力不正分岐を追加する。成功値は既存の safety／guard／stage 結果を維持し、例外の名前・メッセージ・構造による分類は使わない。ID ファクトリー呼出しと入力パースを分離し、未知の依存例外を入力不正と誤分類しない方針が必要。
- 報告（未検証）: 提案: Task route は明示的な入力不正だけを従来の 400 に写像し、Browser start は従来どおり状態再読込の分岐を維持する。Automatic trigger は明示的な入力不正を trigger の INPUT_INVALID に写像し、未知の依存例外は伝播させる。field を trigger まで保持するかは既存契約との整合を確認して決める。
- 報告（未検証）: 指定範囲内で変更が必要と確認できるファイル: src/control-server/workflow/finalizer/finalizer-production-composition.ts、src/control-server/workflow/finalizer/finalizer-automatic-trigger.ts、src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts、tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts、tests/unit/runner-availability-module-boundary.test.ts。最後のテストでは削除対象の二ファミリーだけを列挙から除き、他ファミリーの検証を残す。settings execution 自体の変更は、この設計では確認できていない。
- 報告（未検証）: 最小検証案: 入力不正の field と Task／Automatic の区別、route の 400 と未知例外の 409、trigger の入力不正と Snapshot 障害の区別、Browser 再読込、偽装例外、ID factory／clock／transaction の未知障害、段階別停止と副作用順序を対象 unit test で確認する。実 DB の transaction rollback や production caller 全体は今回検証していない。

## Follow-up

- 指定 read scope 外の Task／Automatic port 利用箇所、route test、integration test と正式要件を確認し、影響ファイルと受入条件を確定する。
- ファクトリーが例外を投げた場合と不正な値を返した場合の分類、および Automatic trigger を越えて field を保持する必要性を決める。
