# parity-runner-distribution-all 実行Summary

- Task: parity-runner-distribution-all
- Worker: slot-1
- Attempt: 95b01e85-aff4-437d-9fcd-a9383690185f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T11:09:12.667Z

## 実行結果

指定範囲をコミット間で静的比較した。公開用メタデータのヘルパーと実際のインストール経路は別であり、Rust側ではリリースマニフェスト、DMG検証、更新失敗時の状態保持に具体的な違いがある。共有検証crateと指定範囲外の呼び出し元を読めないため、全体のパリティや要件上の必須性は確定できない。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree（84ab9b8、f25d5bcの指定範囲）: 静的調査のみ。テストや実装は実行していない。Gitは一時キャッシュを作成できない警告を出したが、参照した内容は取得できた。

## Findings

- 報告（未検証）: 観測: 旧 distribution/manifest.ts は公開DMG用に、バージョンに対応するファイル名、sha256:付きハッシュ、固定HTTPS配布URL、macOS 26、Node、署名識別子、公証状態などの厳密なフィールドを検証する（84ab9b8:distribution/manifest.ts:52、143、151、177、194）。Rust xtaskが生成する RELEASE-MANIFEST は product、protocolVersion、nodeRuntimeに加えて runtimeの実行ファイル・protocol revision・analyzer・TypeScript versionを持つ別形式であり、旧公開マニフェストのURLやartifactSha256とは同じ契約ではない（f25d5bc:xtask/src/assemble.rs:211）。
- 報告（未検証）: 観測: 旧 distribution/verifier.ts は環境、チェックサム、署名、公証を順に検査し、最初の失敗で DISABLED / RELEASE_BLOCKER と理由・各検査状態を返す（84ab9b8:distribution/verifier.ts:136、166、255、278、301）。ただし既定のローカルアダプターはチェックサムのみ実装し、署名と公証は常にfalseである（同:325）。指定された旧ソース範囲内ではこの公開DMGヘルパーの呼び出しを確認できず、インストーラーは別の packaging/release.ts の verifyRunnerDistribution(source, true) を呼ぶ（84ab9b8:src/installation/installation-lifecycle.ts:520、544）。全ソースで未使用とまでは断定できない。
- 報告（未検証）: 観測: 実際の旧 packaging/release.ts はリリースマニフェストと署名済みAppを検証し、DMGではチェックサムsidecar、hdiutil、マウント後のファイル名と配布物を検証する（84ab9b8:packaging/release.ts:965、1070、1175、1192、1228）。Rust xtaskのDMG経路も正式ファイル名、sidecar、hdiutil、署名済みApp検証を使用し、検査後にチェックサムを再確認する（f25d5bc:xtask/src/dmg.rs:53、118、187、224）。旧の公開用ヘルパーを、実際のリリース経路の代替として単純に移植必須とは判断できない。
- 報告（未検証）: 観測: RustのAppインストールはコピーしたApp内のマニフェストからバージョンを読み、インストール用外部マニフェストを再構築して署名検証を委譲する。配布ディレクトリからのインストールでは外部と内蔵のマニフェストをバイト単位で一致させる（f25d5bc:crates/awop-runner/src/installation/install.rs:73、191）。失敗時は確認可能な場合に限り選択と公開済みディレクトリを除去する（同:100、145）。これは旧公開DMGメタデータ検証とは異なる入力経路である。
- 報告（未検証）: 観測: 旧 local-state.ts は厳密なv2状態を解析し、v1 statusをavailabilityとtaskReceiptAllowedに移行し、作成・リセット時はPAUSEDにする（84ab9b8:distribution/local-state.ts:103、139、168、179、215）。指定された旧ソース範囲内ではこれらの外部呼び出しを確認できない。一方、旧インストール更新経路は別途migratorを必須とし、状態のsnapshotと復元を行う（84ab9b8:src/installation/installation-lifecycle.ts:498、638）。
- 報告（未検証）: 観測: Rust更新経路は互換v1/v2状態について移行を行わず、候補をpausedで開始する。開始結果が不明な場合、停止と操作なしを確認できたときだけ旧リリース選択に戻し、ディスク上の最新状態は上書きしない（f25d5bc:crates/awop-runner/src/installation/update.rs:59、129、149）。旧経路のsnapshot復元とは失敗時の挙動が異なる（84ab9b8:src/installation/installation-lifecycle.ts:653）。
- 報告（未検証）: 未確認: f25d5bc:xtask/src/verify.rs:1 と installation/install.rs:6、42 は検証を awop_runner_release に委譲するが、そのcrateは指定されたread_scope外である。署名、公証、マニフェストの詳細な受理条件や旧状態の実際の読込互換性は確認できない。要件・ADR・正式Ticketも具体的な参照先が指定されていないため、観測した差分が必須要件違反かは判定していない。

## Follow-up

- 検証本体の比較には crates/awop-runner-release/src と、旧distributionヘルパーおよび状態の実呼び出し元を含む該当ソースのread scopeが必要。
- 要件上の必須性を判定するには、該当する要件・ADR・正式Ticketの具体的なパスと読み取り範囲が必要。
