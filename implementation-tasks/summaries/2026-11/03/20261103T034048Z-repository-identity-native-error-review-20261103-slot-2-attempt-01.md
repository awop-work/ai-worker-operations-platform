# repository-identity-native-error-review-20261103 実行Summary

- Task: repository-identity-native-error-review-20261103
- Worker: slot-2
- Attempt: e6bffffb-dad9-4912-acc3-d1ee01017d0f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T03:40:48.488Z

## 実行結果

Runner の identity エラーは、検証失敗時の拒否と setup の診断コードを維持しつつ、内部の明示的な結果値と直接生成する組み込み Error に移行できる。Native 側の全コード対応と実際の CI 収集設定は指定された read scope 外のため未確認。

## 変更Path

- なし

## 検証

- 読み取り専用の rg、ソース閲覧、SHA-256 確認: 完了。テスト、サービス、Git 操作、外部接続は実行していない。

## Findings

- 報告（未検証）: 観察: src/repository/repository-identity.ts:17-76 は9種類のコード、メッセージ表、tagged Error の生成・判定を定義する。src/tagged-error.ts:2-16 の WeakMap により通常の偽装オブジェクトは判定を通らないが、公開 constructor で作った Error は注入 runGit から返せる。各コードの生産利用は同ファイル内部の伝播・branch 分岐と src/runtime/runner-repository-setup.ts:250-256 の shell 出力に限られる。LocalRepositoryIdentityError 型・関数の直接利用は tests/unit/local-repository-identity.test.ts にあり、validateLocalRepositoryIdentity と readRepositoryIdentity は src/repository/repository-identity.ts:975-979 に定義される未使用 alias である。
- 報告（未検証）: 観察: setup shell は identity code を JSON の status=incomplete、code として App に渡すため、Error の name・tag・code property 自体は旧内部表現でも、診断コードの文字列はローカル実行時の境界である。tests/unit/runner-repository-setup-ui.test.ts:77 は BRANCH_MISSING の画面文言を検証する。tests/integration/runner-repository-setup.test.ts:53-58 は execute の例外 code を直接検査する。調査範囲内では identity error code の永続化や Control Plane への送信は確認されず、全 Native consumer の確認は範囲外。
- 報告（未検証）: 観察: binding は ALLOWED、Repository と Runner binding は ACTIVE、Runner は PAUSED／AVAILABLE／OFFLINE、承認者は owner と一致し、Project／Repository ID が metadata と一致しなければ拒否する（src/repository/repository-identity.ts:314-424,426-507,530-564）。要件 requirements/05-local-runner.md:147 および AWOP-05-07-C0-S1 は Server と Owner の両方の許可、identity・base branch の fail-closed、ローカル絶対 Path 非開示を要求する。
- 報告（未検証）: 観察: remote は許可された URL／scp／server identifier を正規化し、Git origin には bare local path を認めず、単一 origin と承認 metadata の一致を要求する。GitHub のみ path を小文字化し、他 host は host を保持する（src/repository/repository-identity.ts:586-725,765-786,862-869）。選択 root と Git top-level は realpath で比較する。root の最初の realpath と Git top-level の失敗は安全な診断に変換されるが、:862 の二度目の realpath 失敗は現在未捕捉であり、変更時には raw path を含む OS 例外を外へ流さないよう扱う必要がある。
- 報告（未検証）: 観察: base branch の show-ref は失敗全般を BRANCH_MISSING にするが、注入された既存 tagged Error の一部はそのまま再送出する（src/repository/repository-identity.ts:789-807）。失敗はいずれも拒否であり、実際の不存在と Git 実行不能は診断上区別できない。AWOP-05-07-C2-R2 は別の task branch probe に対する不存在と確認失敗の区別を要求しており、この base-branch probe への同一要件を断定する根拠にはならない。
- 報告（未検証）: 観察: toRepositoryRelativePath は lexical な境界で外側を拒否し、normalizeRepositoryRelativePath は絶対 Path、空要素、.. を拒否する（src/repository/repository-identity.ts:904-972）。symlink の安全性はこの関数の責務ではない。src/analysis/analysis-draft-parser.ts:139-155 と src/initial-analysis/generic-git-analyzer.ts:89-95 は失敗を既存の安全な Error に変換しており、これらの拒否動作を維持する。
- 報告（未検証）: 提案: identity 内部の検証・Git inspection が生成する失敗を、固定された診断理由を含む明示的な成功／失敗結果として返す。setup で結果を直接受け取り、既存コード文字列を shell の incomplete.code に変換する。通常の公開検証 API には直接 new Error の安全な固定メッセージを投げる薄い adapter を残せば、既存の catch による scope 拒否と呼び出し側の契約変更を最小化できる。constructor、tag、Error.code、Error 判定、汎用 error registry は追加しない。返された値のみを診断の根拠にし、捕捉した任意の Error の name、message、code、cause は信頼・出力しない。
- 報告（未検証）: 提案: setup の事前検査だけでなく、AUTHORIZE 後の registerInitialAnalysisRepositoryBinding による再検証でも明示的結果を setup へ渡す経路が必要（src/runtime/runner-repository-setup.ts:190-217、src/initial-analysis/repository-binding.ts:101）。検証失敗なら送信前は AUTHORIZE を行わず、再検証失敗なら保存しない。setup 固有の既存 WeakMap の変更や他ドメインの tagged Error の改修は本件に不要。
- 報告（未検証）: 提案: 最小の編集候補は src/repository/repository-identity.ts、src/initial-analysis/repository-binding.ts、src/runtime/runner-repository-setup.ts、tests/unit/local-repository-identity.test.ts、tests/unit/runner-repository-setup.test.ts、tests/integration/runner-repository-setup.test.ts。後者は例外 property の検査を安全な Error と shell の診断結果の検査に変更する。既存 tests/unit/initial-analysis/repository-binding.test.ts と tests/unit/runner-availability-sync.test.ts は拒否・保存・availability の回帰確認対象で、API 設計によってのみ編集する。既存 UI テストはコードを維持するなら変更不要。
- 報告（未検証）: 提案: focused tests には remote／root 不一致、異なる Project・owner・無効 binding、branch failure、relative path escape、再検証失敗時の未保存、失敗時の未 AUTHORIZE、二度目の realpath 失敗、runGit が秘密を含む Error や旧 constructor 由来 Error を投げる場合の非開示と固定診断を含める。runGit 注入は実 Git、OS 権限、競合や Native 画面を実証しない。実 Git の一時 fixture integration と macOS Native 側の確認は別途必要で、package.json では npm test と test:integration が別経路である。
- 報告（未検証）: ソース識別: src/repository/repository-identity.ts SHA-256 56df0db65167b164059b2f970da78750a1103d5f480f1a6b245e243edf5098ad、src/runtime/runner-repository-setup.ts SHA-256 fae3cde764027f1eecab5ae0acc1861405ad1cd22a955d83f79b8da0ef21ebaa。

## Follow-up

- 設計上の確認事項: base branch の検査不能を従来どおり BRANCH_MISSING と表示するか、Git failure 用の既存診断へ分けるか。いずれも拒否を維持できるが、表示の変更は別判断となる。
- Native の全診断コード対応と integration suite の実 CI 実行を判断するには、指定 read scope 外の native と .github/workflows/ci.yml の確認が必要。
