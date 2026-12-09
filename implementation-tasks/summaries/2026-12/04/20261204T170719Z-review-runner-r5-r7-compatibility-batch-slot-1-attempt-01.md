# review-runner-r5-r7-compatibility-batch 実行Summary

- Task: review-runner-r5-r7-compatibility-batch
- Worker: slot-1
- Attempt: 2c48b1c7-e88d-4db0-bf8c-b22de6722e0a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-04T17:07:19.710Z

## 実行結果

指定された読取範囲で現行 Rust の R5 と R7 の一部を確認した。固定 TypeScript ソースと R7 の永続化を所有する handler は読取範囲に含まれていないため、互換性と再起動時の RESULT_UNCERTAIN の書込み・配信は確定できない。

## 変更Path

- なし

## 検証

- git status --short; git rev-parse HEAD; git diff --stat -- crates/awop-runner/src/cli_adapters crates/awop-runner/src/conversation crates/awop-runner/src/runtime crates/awop-runner/src/transport: 読み取りのみ。HEAD は 1699715a3367d5f2b5e7314d115b98911a1da718。指定範囲内外に既存の未コミット変更がある。テスト、ビルド、外部接続は実行していない。

## Findings

- 報告（未検証）: 観測・R5 Claude result-only: 現行ワークツリーの crates/awop-runner/src/cli_adapters/mod.rs:232 は、非 structured の Claude 出力に type がある場合、type=result、subtype=success、is_error が存在するなら false を要求する。同 :263-298 では result の文字列を REQUEST_MESSAGE または REQUEST_ANSWER の payload に組み立て、認可・出力検査へ渡す。ただし REQUEST_ANSWER では必要な対応情報が欠ける場合に検証で拒否される。同 :914-990 の既存テストは成功、異常イベント、秘密らしい内容、REQUEST_ANSWER の拒否を扱う。この実装とテストは HEAD からの未コミット変更である。固定 TypeScript とのパリティ、旧 callsite、再試行への影響は未確認。
- 報告（未検証）: 観測・R5 preflight: crates/awop-runner/src/cli_adapters/availability.rs:63-105 は version と認証確認を共有する 5 秒の cancellation deadline を設ける。同 :42-51 と :108-120 は終了状態を READY、NOT_AUTHENTICATED、UNAVAILABLE 等に変換し、停止確認不能はエラーにする。crates/awop-runner/src/cli_adapters/mod.rs:429-450 は READY 以外では会話プロセスを開始しない。deadline 到達が旧実装と結果や retry を変えるかは、固定 TypeScript と上流の再試行契約が範囲外のため未確認。
- 報告（未検証）: 観測・テスト範囲: crates/awop-runner/src/cli_adapters/availability.rs:129-179 の portable な注入テストは probe の分類と引数を確認するが、実際の deadline や会話出力は実行しない。mod.rs:914 のテストは Claude 出力を確認するが preflight を通らない。現時点で両条件を一つの既存テストが検証するとは確認できない。
- 報告（未検証）: 観測・R7 relay: crates/awop-runner/src/runtime/initial_analysis.rs:196-203 は現在の session、登録情報、claim を確認し、同 :219-227 は期限と登録情報も配送中の条件に加える。同 :262-274 は処理を analysis::handler::Handler に委譲し、同 :276-293 は mailbox の Result を Outbound::Result として送る。crates/awop-runner/src/transport/initial_analysis.rs:205-221 は command に対して結果を検証し、resultId と operation を使ってメッセージを作る。これは結果を送る経路の証拠であり、再起動時に新たな RESULT_UNCERTAIN が永続化・送信される証拠ではない。
- 報告（未検証）: 観測・R7 既存テスト: crates/awop-runner/src/runtime/initial_analysis.rs:420-425 のテストは draft の同一再送と停止確認不能を扱う。同 :544-562 は停止確認不能時に結果が送られず journal が STARTED のままであることを確認する。mailbox のテストは進捗再送、配送停止、session 変更を扱う。これらから、信頼済み保存結果の再送と中断後に新規生成する結果の区別、再起動後の RESULT_UNCERTAIN の永続化・relay は判定できない。
- 報告（未検証）: 要件上の根拠: spec の requirements/05-local-runner.md:141-143 は現在の対応と権限の確認、古い更新の不反映、重複処理の防止を要求する。requirements/08-maps.md:136-142 は明示的な初期解析と Draft としての保存を要求する。
- 報告（未検証）: 未解決: 固定 TypeScript の revision とファイル、analysis::handler およびその journal 実装と関連テストが指定読取範囲外である。したがって R7 の実際の欠落を特定できず、その欠落に対する最小テストコマンドも根拠を持って指定できない。

## Follow-up

- 固定 TypeScript の revision・対象パスと、Runner の crates/awop-runner/src/analysis 以下の handler、永続化実装、関連テストを読取範囲に追加してください。
