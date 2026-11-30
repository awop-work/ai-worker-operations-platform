# rust-r8-runner-current-release-review 実行Summary

- Task: rust-r8-runner-current-release-review
- Worker: slot-1
- Attempt: 7d5c7db8-a890-49f7-9d22-9461cdcb45fc
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T09:53:15.205Z

## 実行結果

現行配布は Swift host から Node.js runtime を起動する構成で、確認した packaging と CI に Rust 入口への切替はない。更新失敗後の切戻しには、停止未確認の新 Runner が書いた状態を旧スナップショットで置換し得る経路がある。登録済み Runner のアンインストールは失効確認がなければ削除を続行しない。JS runtime のコマンド分岐とビルド定義は指定読取範囲外のため、入口から各処理までの完全な接続とビルド由来は未確認。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: runner の基準 revision は 84ab9b88b281af2aac237c1239f0b1e0951f273a。Rust の crates などは未追跡であり、この revision に含まれない作業ツリーも静的に確認した。
- git rev-parse HEAD: spec の revision は c4d13d8b6f978d3d35b925a8e8166bbf2c3d4699。指定要件の Rust 移植範囲と既存永続形式の維持を確認した。
- 静的なソース・テスト・CI 照合: テスト、Runner、署名、端末操作、外部接続は実行していない。

## Findings

- 報告（未検証）: 【観察：実行順と配布】packaging/release.ts:827-839 は dist/native/runner-host を AWOP Runner.app/Contents/MacOS/awop-runner にコピーし、dist 全体を Contents/Resources/app/dist に再帰コピーする。Info.plist の CFBundleExecutable は awop-runner（同:625）。配布ルートの bin/awop-runner は ../AWOP Runner.app/Contents/MacOS/awop-runner を指す（同:697-714）。LaunchAgent は App 内の同 executable に service を渡す（src/installation/installation-lifecycle.ts:390-397）。
- 報告（未検証）: 【観察：旧 Swift と JS】native/runner-host.swift:24-60 は Contents/Resources/node/bin/node と Contents/Resources/app/dist/src/runtime/main.js を解決する。引数なしでは onboarding を開き、引数ありでは node --use-system-ca main.js に引数を渡して exec する。native/runner-onboarding.swift:401-456 は未導入時に --app-onboarding-install、その後 --app-onboarding-register を Node の同入口へ渡し、同:609-625 は --app-onboarding-uninstall を渡す。JS 側の各コマンド分岐そのものは読取範囲に含まれないため、この対応を入口引数以上には確認できない。
- 報告（未検証）: 【観察：manifest と CI】packaging/release.ts:874-897 は外側 RELEASE-MANIFEST.json に signed/notarized false、App の Contents/Resources/RELEASE-MANIFEST.json に true を書く。App からの導入時は埋込 manifest を一時配布ルートへコピーし、bin のリンクを再構築する（同:916-952）。.github/workflows/ci.yml:72-125 は unit・integration、build、unsigned bundle と distribution/DMG の検証を順に行う。.github/workflows/runner-release.yml:86-158 は build、固定 Node archive、unsigned bundle/verify、署名・notarization、署名済み検証、artifact upload の順である。これらはソース上の経路であり、今回実行していない。
- 報告（未検証）: 【評価：Rust 混入】crates/awop-runner/src/main.rs:255-268 は service 等を Rust 側で処理し、それ以外を同梱 Node と main.js に委譲する候補だが、確認した packaging はこの候補を App 主 executable として指定せず、CI に cargo の呼出しもない。したがって確認範囲内に通常の切替経路は見えない。ただし dist を丸ごとコピーするため、別のビルド工程や既存 dist に Rust 実行物が置かれれば副資材として混入し得る。さらに dist/native/runner-host が Rust binary で置換されれば主入口にもなる。ビルド定義と dist の実内容は範囲外なので、いずれの発生可能性も確定できない。候補は Resources/awop-ca-bundle.pem を要求する（main.rs:64-72, 331-334）が、確認した bundle 組立にその固定 resource の追加は見えず、単純な入口置換の成立は検証されていない。
- 報告（未検証）: 【観察：更新と Journal】src/installation/installation-lifecycle.ts:641-652 は旧 Runner の停止確認後に state 全体を snapshot し、新版へ切替えて起動する。切替後の失敗では同:653-665 が新版の停止を waitForExit なしで試み、その失敗を握りつぶして旧 current に戻し、state を削除して snapshot を復元する（同:474-484）。src/installation/launch-agent.ts:995-1012 では waitForExit がない場合 bootout のみで、PID 消滅を待つ経路（同:869-920）を使わない。よって新版が起動後に Journal を更新し、起動通知喪失や snapshot commit 失敗などで catch に入った場合、停止が未確認でも最新 state を旧 snapshot で置換し得る。旧 Runner の最初の停止確認が失敗した場合は snapshot 前なので、この置換は起きない。tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:345-396 は起動失敗時に旧 state へ戻ることを確認するが、host mock は停止成功のみで（同:79-106）、新版の Journal 書込みや停止失敗は再現していない。
- 報告（未検証）: 【観察：アンインストール】src/installation/installation-lifecycle.ts:741-760 は停止操作後に revokeRunner を呼び、失敗または false なら登録不在が明示された場合を除いて credential・payload・state の削除前に失敗する。同:762-773 が後続削除。src/runtime/runner-app-uninstall.ts:55-58, 99-119 は registration/pending/receipt を照合し、登録がある場合は pending を保存して登録状態を退避し、失効完了後に receipt を保存する。登録が本当に見つからない場合は失効確認なしのローカル削除を許す。tests/unit/runner-app-uninstall.test.ts:257-270 は失効 false で credential とファイルが残ること、同:274-284 は未確認応答後の retry を確認する。停止自体は waitForExit を指定しないため、プロセス終了確認まで保証するものではない。
- 報告（未検証）: 【提案：独立した合成 fixture】実行許可と書込み可能な隔離環境がある別作業で、既存 tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:41-117 の合成配布と注入 host を使い、旧停止成功→新版起動 mock が state 内の Journal に新記録を書いて失敗→新版停止 mock が失敗、の順に制御する。切戻し後の Journal、current、版ディレクトリ、停止オプションを検査すれば、実 LaunchAgent・Runner・署名・Keychain を使わず問題を再現できる。登録済み失効 false/例外と登録不在は別 fixture で削除呼出し順と保持を検査する。実行中プロセスとの競合や実署名の有効性はこの fixture の対象外。
- 報告（未検証）: 【提案：配布 fixture と不足】tests/unit/runner-release-entrypoint.test.ts:72-102 は旧位置の main.js のみを持つ合成 unsigned 配布を拒否し、tests/unit/awop-05-10-r7-dmg-distribution.test.ts:120-155 は合成 payload の App と bin リンクを確認する。追加の隔離 fixture では App 主 executable、Node、正しい main.js、manifest と symlink の対応を静的に検査し、dist 配下への候補 binary 混入と主入口置換を別々に検出することを勧める。現行テストはその候補の不混入や実際の binary 由来を証明しない。実 bundle 構築は macOS と外部プロセスを使うため、今回の制約下では実行していない。

## Follow-up

- JS コマンド分岐と build 定義・生成 dist の読取範囲を指定すれば、入口から installation composition までの接続と Rust binary の混入可能性を追加照合できる。
