# census-runner-installer 実行Summary

- Task: census-runner-installer
- Worker: slot-3
- Attempt: 89836859-74f8-4129-90f8-09c962cd93d6
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T10:50:40.323Z

## 実行結果

指定リビジョンを静的比較した。App の通常ルーティングとインストール・更新・削除の主要な呼び出し先は確認できた。登録・再認証と Repository setup の Rust 実装本体は指定 read scope 外のため、入力とローカル状態チェックの完全な比較は未完了。

## 変更Path

- なし

## 検証

- git ls-tree / git show 84ab9b8 と f25d5bc の指定範囲: 静的な読み取りのみ実施。Git は一時キャッシュを作成できない警告を出したが、対象オブジェクトの読み取りは成功。ホスト操作・テストは実行していない。

## Findings

- 報告（未検証）: 登録: 84ab9b8 の native/runner-onboarding.swift:408,456 は必要に応じてインストール後、--app-onboarding-register を呼ぶ。src/runtime/main.ts:1306,1324,1334 は入力を検証し register 後にサービスを開始する。f25d5bc の native/runner-onboarding.swift:501,507,549 と crates/awop-runner/src/main.rs:236,248,553 は同じ App 呼び出しを Rust onboarding にルーティングし、開始コールバックを渡す。Rust 本体が scope 外のため、対応する入力検証と登録失敗時の状態を判定できない。
- 報告（未検証）: 再認証: 84ab9b8 の src/runtime/cli.ts:143,747,823 は register と reauthenticate を別操作として受け付ける。f25d5bc の crates/awop-runner/src/main.rs:323,519 は両方を pairing parser と cli_pairing にルーティングする。ただし両リビジョンの App 登録呼び出し自体は register であり、Rust parser と処理本体は scope 外のため、対応する入力や既存状態の再認証条件は未検証。
- 報告（未検証）: Repository setup: 84ab9b8 の native/runner-onboarding.swift:1064 と src/runtime/main.ts:1531 は --app-repository-setup を呼び、src/runtime/runner-repository-setup.ts:122,204,230,236,256,260 は確認済み入力、資格情報、登録の不変性、Git 選択と保存前の再確認を扱う。f25d5bc の native/runner-onboarding.swift:1062,1157 と crates/awop-runner/src/main.rs:180,199,223,559 は同じ操作を Rust setup にルーティングし、登録・資格情報・Git・binding のポートを構成する。Rust setup の実装本体が scope 外なので、各チェックが実際に維持されているかは未判定。
- 報告（未検証）: インストール・開始: 84ab9b8 の native/runner-onboarding.swift:405,408,437 と src/runtime/main.ts:1362,1375,1380 は既存インストールを確認し、App bundle をインストールして登録後に開始する。f25d5bc の native/runner-onboarding.swift:501,530 と crates/awop-runner/src/main.rs:358,369,462 は App bundle を Rust install_app に渡し、開始を start_installed にルーティングする。Rust は main.rs:259 で登録状態の存在を開始前に確認する。両者の通常の呼び出し経路は静的に接続されている。
- 報告（未検証）: 更新・失敗時復旧: 84ab9b8 の src/installation/installation-lifecycle.ts:618,641,653 は状態を snapshot し、失敗時に旧 version 選択と状態の復元を試みる。f25d5bc の native/runner-onboarding.swift:339,375 は新たに App 更新を呼び、crates/awop-runner/src/installation/update.rs:129,149,153 は停止確認後に切り替える。開始失敗時は停止と操作なしを確認できた場合だけ旧選択に戻し、最新状態は上書きしない。これは旧実装との明確な挙動差であり、通知喪失時の無条件復元を避ける設計だが、移行要件との適合は指定資料だけでは判定できない。
- 報告（未検証）: アンインストール: 84ab9b8 の native/runner-onboarding.swift:613 と src/runtime/runner-app-uninstall.ts:49,62,99 は状態・pending・receipt の一致を確認し、登録解除と資格情報削除を調整する。f25d5bc の native/runner-onboarding.swift:706 と crates/awop-runner/src/main.rs:537 は Rust uninstall にルーティングし、crates/awop-runner/src/installation/uninstall.rs:218,236,242,248,262 は対象と登録を再確認し、停止、登録解除、資格情報削除、所有データ削除を順に行う。解除処理の全分岐の等価性は未検証。
- 報告（未検証）: 通常の署名 App 経路: f25d5bc の native/runner-host.swift:29,57 は Rust bundle の runtime を選び、引数なしで onboarding を開き、引数ありで runtime に転送する。xtask/src/assemble.rs:193 はその runtime を App に配置する。これは静的な経路確認であり、署名済み成果物の実行確認ではない。

## Follow-up

- 完全な入力・状態チェック比較には、f25d5bc の crates/awop-runner/src/runtime/app、identity pairing・repository_setup と、それらの関連契約を read scope に追加する必要がある。
- 更新の状態復元差が移行要件を満たすか判定するには、該当する正式要件・ADR・Ticket の具体的な参照が必要。
