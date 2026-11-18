# native-error-audit-protocol-20261102 実行Summary

- Task: native-error-audit-protocol-20261102
- Worker: slot-2
- Attempt: 2738862f-fb4f-4e73-a748-5d77b3fcd2e0
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-01T17:56:37.147Z

## 実行結果

指定範囲を読み取り専用で調査した。検出したカスタムエラーファクトリは組み込み Error を生成している。確実に簡素化できる箇所は Task Contract の常に false を返す guard 分岐である。その他は公開 export、エラーの code・name・field、または発行元のオブジェクト識別に依存しており、単純な Error への置換は利用側の確認なしには確定できない。利用側リポジトリ、正式 Ticket、ADR は指定された読取範囲外のため、全候補について本番利用と互換性を確定する受入条件は未達。

## 変更Path

- なし

## 検証

- rg --files common browser-api runner-api tests -g '*.ts' -g '*.tsx' -g 'AGENTS.md' -g 'AGENTS.override.md' -g 'CLAUDE.md': 対象ディレクトリの TypeScript・TSX と入れ子の指示ファイルを列挙。対象内に追加の指示ファイルは検出されなかった。
- rg -n -i 'error|weakset|instanceof|throw|catch|cause|\.code\b|\.name\b|\.status\b' common browser-api runner-api --glob '*.{ts,tsx}': エラー生成、捕捉、識別、メタデータを検索し、候補と参照箇所を確認した。
- rg --files -g '*.ts' -g '*.tsx' -g '!node_modules' -g '!dist' -g '!tests/**' -g '!common/**' -g '!browser-api/**' -g '!runner-api/**' -g 'AGENTS.md' -g 'AGENTS.override.md' -g 'CLAUDE.md': 対象外の TypeScript としてルート index.ts を列挙した。scripts 配下の TypeScript・TSX は検出されなかった。ルート index.ts の内容は指定読取範囲外として読んでいない。
- rg -l 'new (Error|TypeError)|WeakSet|Error &|instanceof Error' common browser-api runner-api | sort | xargs shasum -a 256: 候補を含むソースの SHA256 を取得した。
- tests および requirements の関連文字列検索、package.json と境界 index の確認: 既存テスト、公開 export、関連要件を静的に確認した。依頼に従いテスト、ビルド、外部接続は実行していない。

## Findings

- 報告（未検証）: 観察: package.json は common、browser-api、runner-api と複数の legacy subpath を公開する。common/index.ts、browser-api/index.ts、runner-api/index.ts は対象モジュールを再 export する。公開 factory や guard の削除は、範囲内で呼出しが少なくても互換性変更になり得る。tests/boundary-entrypoints.test.ts:145 と tests/error-api.types.ts:7 は既存の factory、別名、メタデータ、型を契約として確認している。
- 報告（未検証）: 確実な簡素化候補: runner-api/task-contract-schema.ts:653 の isTaskContract は catch 内の guard が真でも偽でも false を返す。guard 分岐を除き catch で直接 false を返せる。公開 guard 自体や validateTaskContract の発行元識別は別の用途があるため維持する。検証案は既存の task-contract-schema.test.ts と型検査。ソース SHA256: 36fefb1c3269029fffacf904833972e26218a37ef39c853e04a383cce8344bbd。
- 報告（未検証）: 実際の発行元識別: common/contracts.ts の SharedContractValidationError は validate／serialize の catch で既発行の失敗を保持し、common/internal-api-contract.ts:363 等はその field を内部 API エラーへ変換する。InternalApiContractError は同ファイル:725 の toInternalApiErrorPayload で発行済みオブジェクトだけを公開 payload に変換し、未知の例外を固定の汎用エラーにする。tests/internal-api-contract.test.ts:37 は偽装・不正 metadata・秘密情報の非露出を検証する。WeakSet は code 一致ではなく同じモジュールが発行したオブジェクトの識別であり、直接 Error や構造比較への置換は挙動を変える。SHA256: common/contracts.ts 922dbf794dc50a274bf19729020ab150881508b03f86536ed24e4fd69b7e6f31; common/internal-api-contract.ts 3236d5834de6c3ddfc7a2b3ae7b4a50ef813ebbb3bb91e31fde45e70691d33b0。
- 報告（未検証）: 実際の発行元識別: runner-api/task-contract-schema.ts:638、runner-api/clarifying-contract.ts:396、runner-api/pairing-client.ts:198、runner-api/task-transport.ts:663、および runner-api/remote-cancel-post-revert-confirmation.ts:151 は、発行済み例外の再送出と未知例外の正規化を区別する。最後の guard は非公開だが例外オブジェクトと stack の保持に影響する。catch 範囲を縮めれば guard を減らせる可能性はあるが、各経路の code・field・例外 identity・未知入力の正規化を比較してから判断する。関連テストは task-contract-schema、clarifying-contract、task-transport、boundary-entrypoints と remote-cancel の各テスト。SHA256: clarifying-contract.ts 8d6a58cc7db3d8ec715be282b7a3936a6f6a96e21a189534a5706316becfe9f0; pairing-client.ts ea66ff6ccdf3eb8d59a0b355885ed9898d69c5c3ec221644250134da55ce686d; task-transport.ts bf4bf9064f3f1147afe7d97c6bce3c99ec584fce82af865d40abb7690e89e565; remote-cancel-post-revert-confirmation.ts ff75f7ddba9a781a2b6deff952604ce9287ce19371372e539493bd026afd1f1b。
- 報告（未検証）: common/operation-validation-error.ts は WeakSet guard と code 付き Error を公開し、common/operation-identity.ts と common/result-event-delivery.ts の各失敗が異なる code を発行する。範囲内では guard による本番 catch は見つからなかったが、公開 guard・別名と各 code は tests/operation-identity.test.ts および tests/boundary-entrypoints.test.ts が使用する。code の照合とオブジェクト identity は別物である。削除可否は利用側確認待ち。SHA256: operation-validation-error.ts 1ef24d9ca154ab041ddf5ce6192afa8c500e33b69332551e6f35304cd748cea3; operation-identity.ts 869e22aa2cac4ed05e31a69ecf595d946fd8d837268ef794177c6f1a52e23b20。
- 報告（未検証）: browser-api/project-removal-contract.ts:158 と project-removal-snapshot.ts は code・field・name 付き Error と guard を使用する。この guard は WeakSet ではなく instanceof Error、name、許可 code・field の構造検査であり、同形の Error も受理し得る。serialize／deserialize と snapshot は既知エラーを再送出するため、直接 Error のみへの置換は区別とログ上の name を変える。既存 project-removal-contract.test.ts と snapshot の異常系で検証し、公開利用側を確認する。project-removal-contract.ts SHA256: 73ed0a82db6b70c6176c773df32a9d630793acf7fb26973974ba070e2da18ce1。
- 報告（未検証）: 単一 code の公開 factory 群: runner-api/planned-task-impact.ts、remote-cancel-transport.ts、runner-protocol-contract.ts の registration、runner-transport-contract.ts、task-checkpoint-receipt.ts、task-workflow-contract.ts、cli-availability-contract.ts、runner-finalizer-contract.ts、runner-initial-analysis-contract.ts、runner-conversation-contract.ts、runner-cli-task-contract.ts の二つ、task-decision-answer.ts はそれぞれ validator の failure 経路から生成される。範囲内では対応する発行元 identity guard を確認していないが、name・code・message と公開 factory が観測可能である。特に tests/task-decision-answer.test.ts:245 は name を検証する。提案はまず利用側の code/name と export 利用を調べ、必要なら metadata を保ったまま内部生成を簡素化すること。単一 code という理由だけで metadata や公開 factory の削除は確定できない。既存の各 contract テスト、boundary-entrypoints、typecheck と配布 entrypoint をまとめて検証する。
- 報告（未検証）: 前項ソース SHA256: runner-api/planned-task-impact.ts b6022db2b0f825a994e8b8be673ffb2bd311873adde2da5f85b85bce5d223f64; runner-api/remote-cancel-transport.ts d3f190d5b804882a048346c98d68f2da3d25cb826e21caafee4edb5847cc9e2e; runner-api/runner-protocol-contract.ts c466cf0e443948bdc2b743d07d8f16db03f995cf0c1cc7b34f4a6ed159ef1b77; runner-api/runner-transport-contract.ts 17de0ab52fe721e9c41bf5d28d3e2e472d96b3ecfb5cf2950202bbaed0b055d5; runner-api/task-checkpoint-receipt.ts a30fe9727b982281127611dad5898ec84aefc072b8f9f6cf31f66568c4eaf19c; runner-api/task-workflow-contract.ts 942cec0866efe6346428f34107906a0fefe1e86143837fc93e2176ccd3983493; runner-api/cli-availability-contract.ts 87bc7f4e834bc79acd8e316d51055f73fd41ac8048d1961cfd9159c085e92132; runner-api/runner-finalizer-contract.ts 4ca4d512dc734be35fb0d21cd3e032f894894f21c64aa519dc4a7517c7394991; runner-api/runner-initial-analysis-contract.ts 9672bf3a4318b7f6a8dc066774db8619db807a52805f76c7dea86788301a092f; runner-api/runner-conversation-contract.ts 71007d0a2695f482200a6b8a437f1048f0d61713857ce97f797e6df0ccd31bff; runner-api/runner-cli-task-contract.ts ddceff7c7349fa233e293597a5120527059dd22b95c73c43d982dfa445ac076b; runner-api/task-decision-answer.ts 0224938b0b3fda5307706e27312337e4b9a2083fcd4c57d11125ad947d570c2a。
- 報告（未検証）: runner-api/request-intake-contract.ts:79 は INVALID_REFERENCE を code に付けた組み込み Error を直接生成し、別経路では通常の Error を生成する。tests/request-intake-contract.test.ts:104 と tests/runner-protocol-contract.test.ts:2183 は code を照合するが、これは identity 比較ではない。code を除去する前に利用側確認が必要。SHA256: 2687034d7830776600860966d65bbd3fa487378b0296caa0f286250d2724a1f7。
- 報告（未検証）: 既に直接組み込み例外を使う箇所は common/repository-scope-assessment.ts、runner-api/code-graph-contract.ts、initial-analysis-transport.ts、initial-impact-supervisor-proposal.ts、task-worktree-identity.ts。common/operation-identity.ts:179 の一時 Error は直後の catch で INVALID_PAYLOAD に正規化される。これらはカスタム factory 削除の対象ではない。TypeError の種別や message は公開 validator の観測可能な挙動であり、変更する必要は確認できなかった。SHA256: repository-scope-assessment.ts 668ecd49b6813b7fb760ba6879885d2192988b8d680ae88e1b440e2d6f38d924; code-graph-contract.ts ca84f3c94b0300e64976f32198e3ef0a5b27af26c0de013a0992c053184e3d68; initial-analysis-transport.ts 9e01c759966ff4bd55be5ef91d915aa5bf0e4073f83f0c65adbc23710bd3ee82; initial-impact-supervisor-proposal.ts 9c9eef54e6019f3b0eed42f877fd3757c28037c360f8133fd6ad66503a2140e3; task-worktree-identity.ts 3da85739e1c988926642045aad924af1e2686f1f49bbf0ca3eac498bb72b5e5b。
- 報告（未検証）: wire の createInternalApiError、validateInternalApiError、serializeInternalApiError 等は Error オブジェクトの factory とは別の公開 payload 契約である。直接 Error への置換対象に含めない。planned-task-impact.ts の別の WeakSet は走査中の祖先管理であり、エラー identity helper ではない。
- 報告（未検証）: 要件確認: requirements/03-request-contract.md:86 は秘密情報等の送信を禁止し、requirements/10-deployment-and-quality.md:134 は復旧失敗時の安全境界維持を要求する。これらは安全な正規化を維持する根拠だが、個々の JavaScript Error の name や WeakSet の実装を指定する証拠ではない。対象の正式 Ticket・ADR、外部 Consumer の実使用、ログ収集と version 移行条件は未確認。
- 報告（未検証）: 実装時の共通検証案: 変更したグループに対応する既存テストを先に実行し、例外の code・field・name・message、未知例外の正規化、必要な identity と公開型を確認する。最終 snapshot では package.json の typecheck、npm test、npm pack --dry-run、git diff --check、および影響 Consumer の互換性確認を行う。今回これらは実行していない。

## Follow-up

- 全候補の本番利用と互換性の確定には、対象 Consumer リポジトリと該当する正式 Ticket・ADR の読取範囲が必要。現時点では公開 factory、guard、metadata の削除を確定しない。
