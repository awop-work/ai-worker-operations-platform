# migration-source-verdict-013 実行Summary

- Task: migration-source-verdict-013
- Worker: slot-3
- Attempt: 51b86e68-a507-4572-b679-3c11754241fc
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:48:46.693Z

## 実行結果

固定コミット 84ab9b8 と f25d5bc のソースを読み、旧9ファイルを個別に照合した。主要な実行経路と失敗時の副作用は確認したが、配布生成全体と旧データ互換の全分岐については証拠が不足するため完了判定を保留する。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree（指定SHA、契約の読み取り範囲）: ソース比較のみ実施。テストや実装は実行していない。git は一時キャッシュを作成できない警告を出したが、対象ソースの読み取り結果は取得できた。

## Findings

- 報告（未検証）: 1 | 対応確認 | 旧:native/keychain-bridge.ts:103,184 | 配布:crates/awop-runner/src/identity/credential.rs:110,168; crates/awop-runner/src/main.rs:236 | 固定service・account・操作別形状を検証し、環境を空にした子プロセスへstdinで要求を送り、5秒制限と出力制限を設ける。配布側はオンボーディングやアンインストールからNativeBridgeを使用する。応答の全異常分岐の同値性は未検証。
- 報告（未検証）: 2 | 一部欠落 | 旧:packaging/release.ts:769,998,1228,1415 | 配布:crates/awop-runner-release/src/sign.rs:468,543,684; crates/awop-runner-release/src/verify.rs:220; packaging/release.ts:1651 | Rustには署名・公証と署名済みレイアウト検証があり、インストール側から署名検証が呼ばれる。一方、調査範囲でRustのsign_appの製品呼出元は確認できず、旧のunsigned build、DMG生成・checksum検証のRust呼出経路も確認できない。配布コミットにはこれらを実行する旧TypeScriptのrelease入口が残る。
- 報告（未検証）: 2 | 保留 | 旧:packaging/release.ts:186,285,458,1070 | 配布:crates/awop-runner-release/src/signing_identity.rs; crates/awop-runner-release/src/sign.rs:410,472; crates/awop-runner-release/src/verify.rs:229 | プロビジョニングprofile・署名identity・署名済み配布物検証の異常分岐をすべて比較できていない。旧版とRust版の各拒否条件、実際の配布生成入口と成果物を示すソース証拠が必要。
- 報告（未検証）: 3 | 一部欠落 | 旧:src/installation/installation-lifecycle.ts:429,498,618 | 配布:crates/awop-runner/src/installation/update.rs:59,129; crates/awop-runner/src/installation/install.rs:217; crates/awop-runner/src/main.rs:356 | 旧更新は停止後に状態をsnapshotし、異なる版間でmigratorを実行、失敗時に状態復元を試みる。Rust更新は互換v1/v2状態について移行せず、開始結果が不確定なら停止と操作不存在を確認できる場合だけ旧版選択へ戻し、最新状態は上書きしない。旧版に存在し得る全状態が互換v1/v2に収まるかは未確認。
- 報告（未検証）: 3 | 対応確認 | 旧:src/installation/installation-lifecycle.ts:554,733 | 配布:crates/awop-runner/src/installation/install.rs:101,191; crates/awop-runner/src/installation/uninstall.rs:212,356; crates/awop-runner/src/main.rs:313,538 | 署名済み配布の検証・版配置・current選択と、停止・登録解除・credential削除後の所有データ削除が実行入口に接続される。インストール失敗時は停止確認なしで選択を消さない設計があり、アンインストールは登録解除に失敗すると後続削除を中断する。
- 報告（未検証）: 4 | 対応確認 | 旧:src/installation/launch-agent-plist.ts:107,148,514 | 配布:crates/awop-runner/src/installation/mod.rs:171,192,217,475 | XMLエスケープ、固定ラベル、起動・再起動、Aqua、throttleとbundle associationを生成・検証する。既存plistではassociationのない旧形式と旧CLIパスも受理し、通常のstart経路で検証後に再生成する。
- 報告（未検証）: 4 | 保留 | 旧:src/installation/launch-agent-plist.ts:254,493 | 配布:crates/awop-runner/src/installation/mod.rs:217 | 旧独自XML parserとRustのplutil変換では、全ての不正XML・entity・重複keyの拒否結果の同値性を確認できていない。両parserの入力分岐とplutilの挙動を示す追加証拠が必要。
- 報告（未検証）: 5 | 一部欠落 | 旧:src/installation/launch-agent.ts:940,981,1033 | 配布:crates/awop-runner/src/installation/mod.rs:475,525; crates/awop-runner/src/installation/launch_stop.rs:24; crates/awop-runner/src/installation/uninstall.rs:315 | 通常起動と停止・削除は接続され、bootstrap応答喪失時は未ロードを確認できた場合だけplistを復元する。旧inspectLaunchAgentの独立した登録状態照会と、任意設定を受ける汎用lifecycle APIに相当するRust入口は調査範囲で確認できない。
- 報告（未検証）: 6 | 対応確認 | 旧:src/installation/runner-command-registration.ts:32,77,103 | 配布:crates/awop-runner/src/installation/mod.rs:278,316; crates/awop-runner/src/installation/uninstall.rs:262; crates/awop-runner/src/installation/install.rs:93 | 所有ディレクトリ内のCLI symlinkと.zshrcのマーカー付きPATHを登録し、競合するリンクや編集済みマーカーを拒否する。PATH編集失敗時には今回作成したリンクを削除し、アンインストール時は所有登録を除去する。
- 報告（未検証）: 7 | 旧試験・ライブラリ限定 | 旧:src/runtime/installation-composition.ts:70,113; tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:433 | 配布:crates/awop-runner/src/installation/install.rs:186,217; crates/awop-runner/src/installation/uninstall.rs:345,356 | 旧compositionは依存性検証、install/updateの委譲、bindingからcredential削除ポートを組み立てる。旧commitのsrc/native/testsの参照探索ではcomposition生成の呼出元はunit testだけで、通常起動への接続は確認できない。配布側は同じ名前のcompositionではなく各実行入口で依存を組み立てる。
- 報告（未検証）: 8 | 対応確認 | 旧:src/runtime/runner-app-uninstall.ts:35 | 配布:crates/awop-runner/src/installation/uninstall.rs:212,327,356; crates/awop-runner/src/installation/revocation.rs:81; crates/awop-runner/src/main.rs:538 | account homeの対象検証、登録・pending・receiptの一致確認、HTTPS登録解除、credential削除とローカルcleanupがApp入口に接続される。解除前にpendingを保存し通常登録を消し、応答喪失時もretry用のbindingを保持する。
- 報告（未検証）: 9 | 対応確認 | 旧:src/runtime/runner-onboarding.ts:40; src/runtime/main.ts:1315 | 配布:crates/awop-runner/src/identity/pairing.rs:48,153; crates/awop-runner/src/main.rs:236 | App入力のpairing requestを検証しHTTPSを必須にして登録処理へ渡す。配布側はmainのApp onboardingからpairingを呼び、成功後のサービス起動にも接続する。

## Follow-up

- 配布生成の正式入口とRust sign_appの呼出元、旧DMG生成・checksum検証との対応を固定SHAの許可済み範囲で追加照合する。
- 旧状態の形式ごとにRust更新が扱える範囲を確認し、旧plist parserとRust/plutilの異常入力分岐、および署名検証の拒否条件を比較する。
