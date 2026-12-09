# review-g2-verified-rust-migration-plan 実行Summary

- Task: review-g2-verified-rust-migration-plan
- Worker: slot-1
- Attempt: 7bc9b4b5-c1b9-4376-8574-d3280a9c4eab
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-05T08:10:11.042Z

## 実行結果

最小の移植先は Control Plane 所有の awop-db plan-local で、既存の計画生成と任意の事前照合を同じ呼び出しにまとめられる。ただし、両環境の wrapper が直ちに新しい引数を必須にすると、既存の署名・digest 検証済み artifact や異なる source revision の binary と互換性がなくなる。先に対応 binary の配布と利用可能な artifact の互換性を確認し、移行期間中の旧 binary の扱いを決める必要がある。

## 変更Path

- なし

## 検証

- 指定された requirements、Ticket、両 deployment wrapper、workflow、packaging、Control Plane CLI・migration 実装、local fixture の読み取り: 完了。コード変更、テスト実行、native build、実 VPS・外部サービス接続は行っていない。指定された control-plane/xtask は存在しなかった。

## Findings

- 報告（未検証）: 観測: deployment/staging/remote-deploy.sh:35、:182、:411、:841、:955、:1060 と deployment/production/remote-deploy.sh:34、:199、:430、:858、:972、:1073 は同じ順序を持つ。SHA256SUMS と archive・unit の artifactDigest、release identity、preflight identity を検証し、展開済み RELEASE-MANIFEST.json の file hash と照合した release/bin/awop-db を awop-control-plane ユーザーとして実行する。plan-local 出力を保存・照合後、必要な既存サービス停止を経て同じ plan を apply-planned-local に渡す。binary の実装所有者は awop-control-plane/crates/awop-control-plane/src/bin/awop-db.rs と migrations.rs である。
- 報告（未検証）: 観測: migrations.rs:20 と :28 の plan は厳格な {version: 1, pending: [{name, checksum}, ...]}。release-manifest.json の migrations は順序付きの同じ name/checksum 要素であり、preflight の pendingMigrations は重複しない安全な名前の配列。両 wrapper は manifest の migrations が preflight の sourceMigrations と完全一致することを先に確認し、pending 名に含まれる manifest 要素を元の manifest 順で抽出する。件数が pending 名の数と一致し、plan.version が 1、plan.pending が抽出結果と順序・内容とも完全一致する場合のみ通す。apply-planned-local は advisory lock 下で plan を再生成・比較し、SQL checksum を書込み前に再検証する（migrations.rs:122、:195）。
- 報告（未検証）: 提案: 既存 plan-local に任意の照合入力を追加し、生成された plan を出力する前に上記と同じ件数・順序・name・checksum の比較を行う。両 wrapper は既存の manifest と検証済み pending 名を呼び出し元側で読み、stdin の JSON として渡せる。run_rust_db の sudo と sh -c は stdin を消費せず exec に引き継ぐ構造なので、サービスユーザーへ incoming manifest の新たなファイル読取権限を与える必要はない。plan 出力は従来どおり保存して apply-planned-local に渡し、失敗時の既存停止順序を維持する。sudo 設定や実際のパイプ実行は環境上未検証であり、編集前に権限と stdin 継承を局所 fixture で確認する。
- 報告（未検証）: 観測: 通常 workflow は Staging が Rust runtime の場合、Production が Control Plane の場合に共通 build-rust-control-plane action を呼び、指定 checkout の commit を release build する（.github/workflows/deploy-staging.yml:398、deploy-production.yml:395、.github/actions/build-rust-control-plane/action.yml:29、:63）。新規 build ではあるが、指定 commit に新 CLI が含まれる保証はないため、常に互換 binary になるとは言えない。
- 報告（未検証）: 観測: deployment/staging/deploy.sh:15 と deployment/production/deploy.sh:15 は指定された artifact directory を受け付け、同じ remote wrapper に送る。tools/awop-ops/src/release.rs:420、:493 は受入済み Staging archive と unit の同一 bytes、digest、receipt 等を確認して Production 用 manifest を作る promotion をサポートする。scripts/deployment/clean-deploy.test.ts:1070、:1235 に同一 archive の promotion と Production wrapper への到達例がある。従って保持・昇格された旧 Rust artifact もこの経路に到達できる。
- 報告（未検証）: 提案: 先に Control Plane 側に後方互換な任意引数を実装・配布し、対象 commit と保持・昇格 artifact の capability を確認する。旧 artifact を継続利用する必要がある限り、既存 Node 照合を旧 binary の明示的な互換経路として残すか、対応済み artifact に限定する運用契約を先に確立する。単に失敗時に Node へ fallback すると、不正な新入力や照合失敗を旧 binary と誤認し得るため、対応判定と照合失敗を区別し、失敗を隠さない。artifact の bytes を差し替えると digest、release ID、Staging acceptance が変わる。
- 報告（未検証）: 観測: scripts/deployment/clean-deploy.test.ts:983 は pending が空の stale plan を拒否し、適用・再起動に進まないことを確認する。:1064 は明示的な {version: 1, pending} を成功例として使用する。fixture の sudo stub は plan-local の出力と apply-planned-local の plan file を模擬するため、実 Rust CLI の stdin 解析・権限・DB lock 自体の検証ではない。両環境の正しい plan、stale plan、入力不正、旧 binary と新 binary の区別、および失敗時に書込みへ進まないことを対象に、実装時に必要な局所検証を追加する。

## Follow-up

- 編集前に、対象となる Staging／Production の source revision と再利用・promotion を許容する artifact の範囲を確認し、旧 binary をいつまで受け入れるか決定する。
- 指定 scope の control-plane/xtask は存在しないため、別の packaging 実装の詳細確認が必要なら対象 path を指定する。
