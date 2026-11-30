# rust-cp-c7-published-map-read 実行Summary

- Task: rust-cp-c7-published-map-read
- Worker: slot-2
- Attempt: 3601fee0-dd81-4ab5-9c5a-86f19dc7427b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T12:49:02.811Z

## 実行結果

認証、PROJECT_VIEW の ProjectRole 判定、クエリ検査、GET route の途中実装を追加した。Map projection は未実装で、認可済みリクエストにも 503 を返す。

## 変更Path

- crates/awop-control-plane/src/browser_maps.rs

## 検証

- env CARGO_HOME=[local path omitted] RUSTUP_TOOLCHAIN=stable CARGO_NET_OFFLINE=true cargo test --workspace --locked --offline: 作業木外の target で実行したが、初回依存ビルド中に中断した（終了コード 130）。テスト結果は未確定。module は未登録のため、このコマンドでは追加ファイルも検証されない。
- env RUSTUP_TOOLCHAIN=stable rustfmt --edition 2024 crates/awop-control-plane/src/browser_maps.rs: 成功。
- git diff --check -- crates/awop-control-plane/src/browser_maps.rs: 終了コード 0。ただし対象は未追跡ファイルのため、内容の検証にはなっていない。

## Findings

- 報告（未検証）: 既存の projection は復元世代、現在 Version、Node と Edge の整合性、Evidence の引継ぎを検証する。
- 報告（未検証）: Repository view は選択に加えて分析進捗と Draft の状態を返す。いずれも未実装。
- 報告（未検証）: 追加 module のコンパイル、実 DB の認可・projection・成功ワイヤ形式は未検証。

## Follow-up

- 既存契約に沿って Map projection と Repository view を完成させ、Coordinator による module 登録後にコンパイルと対象テストを実行する。
- 専用 DB fixture で未認証、別 Project、各 ProjectRole、Version・Node・Edge・Evidence とエラー応答を検証する。
