# review-g2-rust-control-plane-deploy-node-validation 実行Summary

- Task: review-g2-rust-control-plane-deploy-node-validation
- Worker: slot-1
- Attempt: b06a05f2-f3a9-479b-bec4-288acfe0f5a3
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-05T06:50:23.165Z

## 実行結果

Staging と Production の Rust Control Plane 配布経路をローカルソースから追跡した。既存の awop-ops はジョブ側の Rust archive 検証を所有できるが、VPS 側の初期検証時点では配布対象 Rust バイナリをまだ安全に実行できない。指定された control-plane/crates/awop-db は存在しないため、その実装と DB 非接続インターフェースの確認は未完了。

## 変更Path

- なし

## 検証

- ローカルの Git HEAD、対象ソース、Workflow、Ticket、fixture の読み取り: spec HEAD は 1b4d7967a89e55a57ed8a07c58ef19822430d8a9、control-plane HEAD は 3dc0c73554354d78095da29ef63d72f339b6bad8。両作業ツリーに未コミット変更があり、報告は現行作業ツリーの観察。外部接続、テスト、変更は実施していない。
- control-plane/crates/awop-db の存在確認: 指定されたディレクトリは存在しない。指定スコープ外の実装を代替として読んでいない。

## Findings

- 報告（未検証）: 観察: ジョブ側の両 deploy.sh では、35 行が bootstrap Node の SHA-256、37–86 行が schemaVersion 3、対象、commit、archive と unit の複合 digest、release ID、環境 URL を検査する。Staging は runtime も出力する。対象は deployment/staging/deploy.sh と deployment/production/deploy.sh。
- 報告（未検証）: 観察: VPS 側では deployment/staging/remote-deploy.sh:18–38 および deployment/production/remote-deploy.sh:17–37 が Node のファイル種別・checksum・version と SHA256SUMS を確認し、その後 41 行／40 行から Node で manifest、artifact digest、ID、attempt、互換宣言、runtime を検証する。Production の 91–110 行は direct build または Staging provenance も検証する。
- 報告（未検証）: 観察: 同 remote-deploy.sh の Staging 181–226 行／Production 198–243 行は、sudo 読取りした preflight 成功記録と対象 attempt、重複しない pending 名、Rust archive の migration 名・checksum を照合する。Staging 356–375 行／Production 375–394 行は失敗時に既存成功記録を保護し、Staging 503–541 行／Production 522–560 行は rollback 対象の成功記録、release identity、migration 証拠、旧 Node record の runtime 省略互換を検証する。記録生成・metadata 抽出にも Node が到達する。
- 報告（未検証）: 観察: Rust archive の展開前検査は Staging remote-deploy.sh:755–773／Production:772–790。重複、path、種類、mode の allowlist を検査する。展開または既存 release との完全比較後、Staging:840–867／Production:857–884 は両 ELF の種別・mode・checksum と migration SQL の checksum を manifest と照合する。続く Staging:955–970／Production:972–985 は awop-db plan-local の結果と検証済み pending 名・checksum を照合する。
- 報告（未検証）: 観察: ジョブでは .github/actions/build-rust-control-plane/action.yml:67–79 で Linux amd64 の build と awop-package-release を実行し、同じ成果物を scripts/awop-ops control-plane-rust-release に渡す。tools/awop-ops/src/release.rs:254–330 は archive member、ELF、manifest と全ファイル checksum を検査し、415–470 行は source migration tree と照合して release manifest を生成する。これは既存のジョブ側 Rust 検証主体であり、サービス起動や DB 接続を必要としない検査である。
- 報告（未検証）: 観察: VPS に送る既存の配布物は archive、unit、manifest、SHA256SUMS、awop-node である（deployment/staging/deploy.sh:107–129、deployment/production/deploy.sh:107–124）。従って最初の remote manifest・record・archive 検査時点では、新 release の Rust executable はまだ展開されていない。Staging remote-deploy.sh:863／Production:880 のファイル照合成功後に初めて新しい両 executable の内容と ELF が現行検査により確認され、実際の最初の awop-db 呼出しはそれぞれ 956／973 行の plan-local である。前段の archive 検査を未検証の archive 内バイナリに移すことは循環する。
- 報告（未検証）: 観察: preflight は build より前に実行され（.github/workflows/deploy-staging.yml:225–245,397–399、deploy-production.yml:222–240,394–396）、既存 preflight 転送には manifest と awop-node が使われる（deployment/staging/preflight.sh:191–206、production/preflight.sh:191–206）。既存の遠隔 bootstrap がそれ以前に新 Rust バイナリを提供するとは言えない。
- 報告（未検証）: 提案: 最小の一体範囲は、ジョブ側で awop-ops の既存 release 検査を再利用し、VPS 側では検証済みバイナリの利用可能時点を境界として manifest／ファイル、attempt と成功記録／recovery、migration plan 照合をまとめて移す設計を検討すること。前段の信頼確立を同等に保つ手段が未確認のため、既存 Node bootstrap、Web 経路、旧 record の runtime 省略、成功記録保護、archive 展開前検査を削除できるとは結論できない。追加の遠隔コマンドや配布依存を前提にはしない。
- 報告（未検証）: 根拠: requirements/10-deployment-and-quality.md:91 は対象運用 Tooling の Rust 移植と永続形式の維持、同:142 は不明な migration 状態や互換性で停止継続を求める。implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-02-C0-deploy-sequence-contract.md:75–100 は事前検査、順序、失敗停止、成功記録を規定する。
- 報告（未検証）: 観察: scripts/deployment/clean-deploy.test.ts:919 の合成一体 fixture は ELF 形式のダミーと migration tree を作り、stale plan の停止、drain／stop／migration／recheck の失敗、Staging 成功、同一 bytes の Production promotion と失敗ケースを検証する。これは source 上の assertion であり、今回テストを実行した結果ではない。

## Follow-up

- awop-db の実装が移動済みであれば、実際の所有パスを read scope に追加してほしい。既存 CLI の DB 非接続モードと、遠隔側で利用できる検証インターフェースを確認する必要がある。
- VPS 側の初期 validator を Rust に置き換える場合は、既存の配布・信頼境界の中で、展開前に実行可能な信頼済み Rust executable の具体的な入手経路を確認する必要がある。
