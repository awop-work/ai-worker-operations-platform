# rust-r2-runner-http-tls-investigation 実行Summary

- Task: rust-r2-runner-http-tls-investigation
- Worker: slot-1
- Attempt: 64703c69-3647-4776-aa91-01b190b44dc7
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-23T18:33:37.507Z

## 実行結果

旧 HTTP Client の主要な接続条件と移植境界を整理した。macOS のネイティブ API は候補になるが、指定 Cargo キャッシュでの依存利用、Node と同等の信頼ストア、配布版での実ロードは確認できていない。

## 変更Path

- なし

## 検証

- git diff --check: 成功。
- Node 24.22.3 で --use-system-ca を指定し、CA 種別ごとのロード状況を件数のみ確認: 同梱 CA は確認できたが、制限された実行環境では system CA は 0 件だった。配布アプリや通常の利用者環境でのロード結果を示すものではない。証明書の内容は表示していない。
- macOS SDK と指定 Cargo home のディレクトリ確認: Darwin と macOS SDK 27.0、Foundation・Security・CFNetwork framework の存在を確認。指定 Cargo home は存在するが registry に package source/cache ディレクトリは見当たらなかった。
- rustc --version: rustup が一時ファイルを作成できず失敗。toolchain の実行可能性は未確認。

## Findings

- 報告（未検証）: 観測した版: Runner HEAD は 84ab9b88b281af2aac237c1239f0b1e0951f273a、仕様側 HEAD は c4d13d8b6f978d3d35b925a8e8166bbf2c3d4699。Cargo.toml、Cargo.lock、crates は未追跡のため HEAD の内容ではなく現在の作業状態として扱った。Protocol の Rust 依存は a716dbb4c07967feb1737922408bedfc794b4164 に固定されている（crates/awop-runner/Cargo.toml、docs/migrations/rust/compatibility-matrix.md）。
- 報告（未検証）: 起動と信頼: native/runner-host.swift:59 は引数付き起動で同梱 Node に --use-system-ca を渡す。引数なしは onboarding に分岐するため、その後の起動経路は指定範囲だけでは確認できない。packaging/release.ts:21 と .github/workflows/runner-release.yml:99 は配布用 Node 24.22.3 を固定する。一方 package.json:17 の開発起動には同フラグがない。Node の同梱 CA とシステム CA の双方を移植時の比較対象とする必要がある。
- 報告（未検証）: ローカルの Node 24.22.3 による限定的な観測では、--use-system-ca 付きでも system CA が取得されなかった。実 Keychain の内容を調べる権限はなく、sandbox の影響や通常環境との差、配布バイナリでの実ロードは未解明である。信頼ストアが完全に一致すると結論できない。
- 報告（未検証）: 接続条件: src/runtime/runtime-configuration.ts:85 は HTTP または HTTPS の origin を受け付け、資格情報、path、query、fragment を拒否して正規化する。Task と Conversation の接続はさらに HTTPS を要求する（src/transport/task-transport-http.ts:1213、src/transport/conversation-transport-http.ts:353）。requirements/05-local-runner.md:139 は Runner 通信に HTTPS または WSS を要求する。この差を一律の HTTPS 強制として移植前に確定しない。
- 報告（未検証）: 認証と redirect: Task、Conversation、登録済み操作は JSON POST と device credential の Bearer 認証を使う。登録・資格情報操作には条件付き認証がある（src/cancel/remote-cancel-http.ts:296）。availability、repository bindings、unregister は redirect を拒否するが、一般の cancel、Task、Conversation POST は redirect を明示せず fetch の既定に従う。unregister は応答の redirect と最終 URL も確認する（src/cancel/remote-cancel-http.ts:673、src/runtime/runner-repository-setup.ts:217）。redirect の統一は互換性と認証境界の仕様判断を要する。
- 報告（未検証）: 時間制限と失敗: Task は送信開始前を not-sent、それ以降の失敗を unknown と区別し、HTTP 認証失敗、古い session、拒否、unavailable、応答不正を分類する（src/transport/task-transport-http.ts:294、1050）。Conversation は timeout と unavailable を区別し、start に別の下限を持つ（src/transport/conversation-transport-http.ts:421、620）。Remote cancel は timeout・通信失敗を unavailable とし、一部の競合を stale と識別する（src/cancel/remote-cancel-http.ts:181）。Task と Conversation のタイマーは fetch の応答後も JSON 読み取りが完了するまで生存するが、Promise.race 自体は fetch のみを対象にしており、本文読み取り完了の期限保証は別途検証が必要。
- 報告（未検証）: 主要 caller: remote-cancel-http.ts は登録、再認証、credential、availability、session 接続、取消し、finalizer と unregister を担う。task-transport-http.ts は session 接続、claim、結果・artifact 等の送信と delivery の不確実性を扱う。conversation-transport-http.ts は claim、context、start、send、delivery を扱う。runner-repository-setup.ts は repository bindings と availability に依存する。transport-session-authority.ts:580 は credential 操作を独立した deadline と安全なエラーへ包む。
- 報告（未検証）: 候補評価: SDK にある Foundation/CFNetwork と Security を用いる macOS ネイティブ HTTP/TLS は、追加 Cargo HTTP crate を前提としない候補である。ただし framework の存在だけでは Rust からの連携、redirect・取消し・送達状態や Node 同梱 CA と system CA の合成の同等性は証明できない。Node 同梱 CA を再現するには、その取得・配布・更新方法を別途確定する必要がある。Node 全体の sidecar は提案しない。
- 報告（未検証）: 固定 Cargo.lock に reqwest、hyper、rustls、native-tls、security-framework、openssl、curl、ureq、tokio、webpki-roots、rustls-native-certs は見当たらない。指定 Cargo home の registry は package source/cache を保持しておらず、これらのオフライン取得・ビルド可能性は確認できない。追加 crate を選ぶ場合は必要な依存一式の取得と固定が外部依存となる。
- 報告（未検証）: 検証境界: Node と候補実装の信頼差、独自 CA、拒否・期限切れ証明書、redirect、応答紛失、cancel、session 世代、認証エラーの比較には制御された fixture が必要。実 Keychain、実サービスへの接続、依存 download、署名・notarization は今回未実施。macOS 配布版の信頼と署名・notarization は release gate で別途確認する（requirements/05-local-runner.md:36）。
- 報告（未検証）: 既存テストの再利用候補は docs/migrations/rust/compatibility-matrix.md:18 の Protocol task-transport、remote-cancel-transport、task-checkpoint-receipt、initial-analysis-progress。個別テストの中身や Runner 側 HTTP テストは指定 read scope に含まれず、再利用できる具体的ケースは未確認。R7 解析の既存テストは同文書:24 に記載される。

## Follow-up

- Session scope の AC 案: 登録済み identity・origin・restore generation の照合、接続時の新 session、古い応答の拒否、credential authority の期限と安全な失敗を既存契約と照合する。HTTP 実装には依存注入した境界だけを使う。
- Transport scope の AC 案: Node の同梱 CA と system CA に対する互換性を fixture と配布環境で確認し、caller ごとの origin、redirect、認証、timeout、取消し、HTTP エラーと応答検証を再現する。送信前と送達不明を区別し、自動再送で外部操作を重複させない。Session の状態管理と受領意思の判断は実装しない。
- 受領意思 scope の AC 案: Session の現行性と Transport の送達結果を入力として claim・結果受領・再接続後の照合を扱い、応答紛失時は未送信と送達不明を区別する。HTTP/TLS や credential 保管を所有しない。
- 計画 20261122 §7 の本文、R1/P3 の成果、対象 Runner の既存テスト、および onboarding 後の起動経路は指定 read scope 外のため未確認。追加の読み取り範囲を指定し、信頼ストアの互換条件とテストケースを確定する必要がある。
