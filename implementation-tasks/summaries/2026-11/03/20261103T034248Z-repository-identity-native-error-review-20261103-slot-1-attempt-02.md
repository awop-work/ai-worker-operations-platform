# repository-identity-native-error-review-20261103 実行Summary

- Task: repository-identity-native-error-review-20261103
- Worker: slot-1
- Attempt: 5f65bd1e-4c13-4f73-a4bd-5bb11346c846
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-03T03:42:48.544Z

## 実行結果

現行ソースの読み取り専用調査を完了した。identity の Error タグは削除できるが、Native の案内に使われる失敗分類と、AUTHORIZE 後の再検証結果は明示的な戻り値で保持する必要がある。基準 Branch の Git 検査失敗は BRANCH_MISSING のままとする。

## 変更Path

- なし

## 検証

- 指定された Runner の src、tests、native および要件・対象 Ticket の静的調査: 実施。テスト、実装、外部サービス、CI は実行・調査していない。出典は調査時のローカル作業ツリーであり、コミット ID による固定は確認していない。

## Findings

- 報告（未検証）: 観測: src/repository/repository-identity.ts:17-76 の9種類の code、Error 型・factory・判定関数は、src/tagged-error.ts の WeakMap に登録された Error の形である。直接の本番判定は同ファイルの Git catch と src/runtime/runner-repository-setup.ts:250-255 に限られる。tests/unit/local-repository-identity.test.ts は判定関数と code を検査し、factory も import しているが呼び出していない。validateLocalRepositoryIdentity と readRepositoryIdentity は同ファイル末尾の export alias で、指定範囲に利用箇所はない。
- 報告（未検証）: 観測: code は永続 binding や HTTP の AUTHORIZE payload には入らない。一方、setup shell は {status:'incomplete',code} を Native 子プロセス向け stdout JSON に出すため、code の一部は実際のローカルプロセス間契約である。native/runner-onboarding.swift:1021-1055 は BRANCH_MISSING／BRANCH_INVALID を基準 Branch 案内、MISMATCH／REMOTE_INVALID／INPUT_INVALID／GIT_COMMAND_FAILED を Git root・origin 案内に変換する。BINDING_INVALID、PATH_INVALID、PATH_OUTSIDE_REPOSITORY は専用分岐がなく既定案内となる。未知 code や生の例外文は表示しない。
- 報告（未検証）: 観測: src/runtime/runner-repository-setup.ts:183-217 は catalog 取得後、選択された Project／Repository の root・origin・Branch を検証してから AUTHORIZE を送り、返却された Runner／Owner／Project／Repository と remote／Branch を照合する。registerInitialAnalysisRepositoryBinding は src/initial-analysis/repository-binding.ts:101-120 で ALLOWED／ACTIVE の binding と Git を再検証してから保存する。この二度目の検証失敗も現在 shell に identity code が届く。サーバー許可後の失敗を保存成功と扱ってはならない。
- 報告（未検証）: 観測: identity 検証は binding の owner と authorizedBy、Project／Repository の一致、許可状態、Repository の ACTIVE 状態を要求する。remote は形式と credential を制限し、GitHub 以外は host を比較値に残し、Git origin に相対的な bare 値を許さない。root は realpath で存在を確認し、Git top-level の実体と選択 root の実体が一致する必要がある。Branch は形式検証後、local refs/heads を show-ref で調べる。repository-identity.ts:799-806 は通常の Git 検査失敗を BRANCH_MISSING に変換する。
- 報告（未検証）: 観測: repository-identity.ts:909-971 のパス検査は字句上の相対パス境界であり、絶対パス、空要素、親への脱出を拒否する。symlink 解決をこの関数の保証に追加してはならない。analysis-draft-parser.ts:138-156 と initial-analysis/generic-git-analyzer.ts:88-96 は例外をそれぞれ安全な既存エラーに変換する。initial-analysis/runner.ts:734-740 は検証失敗を BINDING_MISMATCH にし、runner-availability-sync.ts:119-156 は検証失敗で受領許可を閉じる。transport の PROJECT_SCOPE_DENIED は別の認可契約であり、identity タグの撤去で変更しない。
- 報告（未検証）: 提案: repository-identity.ts の内部検証を、成功値または固定された失敗分類を返す明示的な判別 union にする。検証地点で分類を生成し、外部の runGit、realpath、proxy 等から投げられた任意値の name・code・message を信用しない。Git 実行とその出力の検証を分け、rev-parse／origin の例外は安全な GIT_COMMAND_FAILED、show-ref の例外は既存どおり BRANCH_MISSING にする。選択 root の再 realpath も安全な失敗へ閉じ、生のパスや stderr を返さない。
- 報告（未検証）: 提案: 既存の公開検証関数や alias は成功時の返り値を維持し、失敗時は固定文言の直接の new Error を投げる薄い wrapper とする。setup のみ詳細な明示結果を消費する内部経路を設け、既存の Native code 文字列へ固定的に写像する。Error の name、message、code や別の WeakMap から分類を復元しない。無関係の setupFailureCodes を新たな identity エラー登録簿として利用しない。
- 報告（未検証）: 提案: AUTHORIZE 後は repository-binding.ts に同じ検証結果を消費して保存まで行う内部結果経路を設け、setup がその失敗分類を直接受け取る。既存の registerInitialAnalysisRepositoryBinding は必要なら薄い throwing wrapper として他の呼び出し元を維持する。setup 内部の結果は shell が incomplete JSON と非ゼロ終了へ変換し、既存 execute の例外契約が必要な呼び出し元には直接の Error を返す wrapper を用意できる。失敗時は保存、consent、COMPLETE_SETUP を進めない。
- 報告（未検証）: 変更候補: src/repository/repository-identity.ts、src/initial-analysis/repository-binding.ts、src/runtime/runner-repository-setup.ts。既存の Native code と成功契約を保持する設計なら native/runner-onboarding.swift や他の本番 caller の編集は不要。identity の戻り値を公開 API ごと変更する設計では、task-worktree-lifecycle.ts、initial-analysis/runner.ts、runner-availability-sync.ts、remote-cancel-production-host.ts などの caller まで変更が広がる。
- 報告（未検証）: 必要なテスト編集: tests/unit/local-repository-identity.test.ts のタグ／code assertion を直接 Error と明示結果の検証へ置換し、偽装 code・秘密を含む任意例外、realpath／Git 失敗、Branch、remote、binding、パス脱出を確認する。tests/unit/runner-repository-setup.test.ts に AUTHORIZE 前の拒否と、AUTHORIZE 後の再検証失敗それぞれの shell code、保存・consent 不実行、生情報非露出を追加する。tests/integration/runner-repository-setup.test.ts の Error code assertion は直接 Error と shell 結果に合わせて変更する。tests/unit/runner-repository-setup-ui.test.ts は既存 code が維持されることを確認し、Branch と root／remote の表示、および未知 code の既定表示を対象にする。
- 報告（未検証）: 検証上の限界: package.json では npm test は unit のみで integration は別 command。UI test は macOS 限定であり、Swift compile・Native 実画面、実 Keychain、実 Control Plane、署名配布の保証にはならない。今回いずれも実行していない。Hosted CI は指定どおり調査していない。
- 報告（未検証）: 未解決事項: 現行の show-ref catch は、内部 factory が作った非 GIT_COMMAND_FAILED の identity Error を注入 runGit が投げた場合だけその分類を再送する。任意の thrown Error を信用しないという明示条件と両立するため、移行後はこの人工的な注入ケースも BRANCH_MISSING に収束させる必要がある。通常の実 Git 失敗と Native 表示に変更はない。

## Follow-up

- なし
