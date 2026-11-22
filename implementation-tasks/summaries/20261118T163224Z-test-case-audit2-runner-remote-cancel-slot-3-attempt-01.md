# test-case-audit2-runner-remote-cancel 実行Summary

- Task: test-case-audit2-runner-remote-cancel
- Worker: slot-3
- Attempt: 5ecfeab6-dbfc-4124-bc1b-cbac2992ba81
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-18T16:32:24.870Z

## 実行結果

固定コミットを確認し、指定された29宣言を一度ずつ判定した。24宣言は残す、2宣言は統合後削除可、3宣言は仕様または代替の根拠が不足するため未判定。ファイル変更とテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|151,153|残す|5種のCredential Authority操作で要求内容や認証ヘッダーが食い違うと、認証・ローテーション処理が失敗する。親宣言と子宣言は同じ表駆動ケースを構成する|src/cancel/remote-cancel-http.ts:245、src/cancel/remote-cancel-http.ts:295、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:95: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|174,177|残す|Binding不一致または要求不正時にCredentialを読み送信すると、不適切な宛先への秘密情報送信や無効要求の送信につながる。親子は同じ拒否ケースを構成する|src/cancel/remote-cancel-http.ts:253、src/cancel/remote-cancel-http.ts:287、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:180: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|205,208|残す|不正Credentialを含むAuthority要求が送信されると、認証処理を誤らせる。親宣言は子ケースに加え、二つ目のgetterが例外を投げる場合も検査する|src/cancel/remote-cancel-http.ts:295、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:210、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:218: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|228|残す|親宣言内の復旧後検査アダプターが旧Credentialを使うと、失効後の再認証に失敗する。子宣言だけではこの経路を検査しない|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:244、src/cancel/remote-cancel-http.ts:423、src/credentials/credential-lifecycle.ts:168: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|235|残す|任意CredentialがないAuthority要求でヘッダーの選択が壊れると、対応する認証・失効処理が失敗する|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:229、src/cancel/remote-cancel-http.ts:295: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|252|残す|操作ごとのAuthority応答が不正でも受理されると、Credentialの状態やローテーション結果を誤認する|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:251、src/cancel/remote-cancel-http.ts:300、src/cancel/remote-cancel-http.ts:418: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|262|未判定|親宣言はHTTP失敗に加え、要求と異なるoperationの応答を受理する現行挙動を固定している。異なるoperationを受理すべきという要件を確認できず、この部分を削除・維持する判断にはAuthority応答の相関契約が必要|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:276、src/cancel/remote-cancel-http.ts:300、src/cancel/remote-cancel-http.ts:418: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|268|統合後削除可|Authorityの400・401・503分類が壊れると拒否、認証失敗、再試行可能な障害を区別できない。共通postを使う872のケースへAuthority呼出しと例外の検査を移せば子宣言を削除できる|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:263、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:872、src/cancel/remote-cancel-http.ts:207、src/cancel/remote-cancel-http.ts:300: 代替先と不足する検査を静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|287|残す|AuthorityからのISO日時をDateへ変換できないと、有効なCredentialがLifecycleで利用不可と判定される|src/cancel/remote-cancel-http.ts:117、src/credentials/credential-lifecycle.ts:398、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:309: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|314|残す|不正または整合しないCredential日時を受理すると、無効なCredentialを使用する可能性がある。検査結果にCredentialを含めないことも確認する|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:315、src/credentials/credential-lifecycle.ts:398、requirements/05-local-runner.md:48: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|331|残す|登録成功時にCredential保存より先にstateを確定したり、返却値やstateにCredentialを含めたりすると、利用不能な登録や秘密情報露出が起きる。onboarding側の近いテストは保存順を確認するが、state本文と返却値の全検査を代替しない|src/cancel/remote-cancel-http.ts:353、src/cancel/remote-cancel-http.ts:369、tests/unit/awop-05-10-r7-app-onboarding.test.ts:256、requirements/05-local-runner.md:46: 近接ケースと静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|390|残す|Keychain保存失敗時にも登録stateが保存されると、Credentialのない登録が成立したように見える。331は保存成功経路であり代替しない|src/cancel/remote-cancel-http.ts:366、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:409、requirements/05-local-runner.md:46: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|427,446|残す|再認証で異なるRunner・Owner・originや古いgenerationを受理すると、既存Bindingが別の状態に置換される。登録と再認証の分岐も同じ表で検査する|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:437、src/cancel/remote-cancel-http.ts:335、src/credentials/runner-registration-state.ts:170、requirements/10-deployment-and-quality.md:134: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|511|残す|同一Bindingの再認証で新Credentialとgenerationを保存できないと復旧後に接続できない。同一generationの再応答も検査し、拒否経路を扱う427とは異なる|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:566、src/cancel/remote-cancel-http.ts:340、src/cancel/remote-cancel-http.ts:353: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|582,595|残す|再認証でCredential更新後にstate保存が失敗した場合、旧Credentialへの復元または復元失敗時のstate消去が壊れると、古い登録と未知のCredentialが組み合わされる|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:589、src/cancel/remote-cancel-http.ts:369、requirements/10-deployment-and-quality.md:134: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|664|残す|Session接続、claim、Result、post-RevertのパスやBearerヘッダーが壊れるとCancel処理や確認が進まない。確認本文とCredentialが本文に混入しないことも検査する|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:702、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:745、src/cancel/remote-cancel-http.ts:455、src/cancel/remote-cancel-http.ts:623、requirements/07-conflict-and-gates.md:333: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|767|残す|不正SessionやSnapshotでCredentialを読み送信したり、JSON化不能な確認を送信したりすると、無効な確認または秘密情報への不要なアクセスが生じる|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:791、src/cancel/remote-cancel-http.ts:631、src/cancel/remote-cancel-http.ts:195: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|802|残す|post-Revert確認の503後に同じ操作を再送できない、または本文が変わると、Remote確認の完了が阻害される|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:839、src/cancel/remote-cancel-http.ts:649、requirements/07-conflict-and-gates.md:333、requirements/13-decisions.md:26: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|849|統合後削除可|post-Revert要求がタイムアウトしてもabortされないと通信資源が残る。1020は同じpost実装で送信停止と応答本文停止のabortを検査するが、削除前にpost-Revert呼出しでのabortとUNAVAILABLEを1020相当の共有テストへ具体的に移す必要がある。この宣言自体は再試行を実行していない|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:861、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:1048、src/cancel/remote-cancel-http.ts:180: 代替先と不足する検査を静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|872|残す|400、401・403、408・425・429・503の分類が壊れると、post-Revertの拒否と認証・一時障害を呼出し側が区別できない|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:879、src/cancel/remote-cancel-http.ts:207、src/cancel/remote-cancel-http.ts:649: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|913|残す|登録stateの保存で権限、renameまたは秘密情報除外が壊れると、ローカルstateの露出や不完全な更新につながる。ただし模擬filesystemへの呼出し検査であり、実filesystemの原子性や実効権限の証明ではない|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:917、src/credentials/runner-registration-state.ts:244、requirements/05-local-runner.md:46: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|946|残す|registration読込中またはCredential取得中にSessionが無効化された際、claim・Result・確認を送ると古いSessionによる処理が発生する。各境界と3操作の組合せを検査する|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:944、src/cancel/remote-cancel-http.ts:475、src/cancel/remote-cancel-http.ts:600、src/cancel/remote-cancel-http.ts:623、requirements/07-conflict-and-gates.md:360: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|986|未判定|Result送信開始後にSessionが無効化された場合、このテストは既に送信した要求の成功応答を受け入れる現行挙動を固定する。送信後の応答を受け入れるべきか破棄すべきかを示す該当契約と、呼出し側の必要な観測の確認が不足する|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:1012、src/cancel/remote-cancel-http.ts:618、requirements/07-conflict-and-gates.md:360: 静的照合
- CASE|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts|1020|残す|Resultの409 staleを他の拒否や認証・通信障害と誤分類すると、古い結果の扱いや再試行判断を誤る。応答本文の読取停止と通信停止のタイムアウトも検査する|tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:1030、tests/unit/awop-07-12-r6-remote-cancel-http.test.ts:1048、src/cancel/remote-cancel-http.ts:207、requirements/07-conflict-and-gates.md:360: 静的照合

## Findings

- 報告（未検証）: 262行の親テストが異なるoperationのAuthority応答を受理する現行挙動を肯定している。仕様上の正否を確認できず、認証状態や失効結果の取り違えを防ぐ相関条件の確認が必要。
- 報告（未検証）: 986行は送信後にSessionが無効化されたときの成功応答を受け入れる挙動を固定する。送信前の無効化を扱う946行とは異なり、その期待動作を要件から確定できなかった。
- 報告（未検証）: 849行はタイトルに再試行可能とあるが、実際にはタイムアウトとabortだけを検査する。再送と同一本文は802行が別途検査する。
- 報告（未検証）: 582行のclear失敗ケースは操作がエラーになることを検査するが、state消去に失敗した後の永続的な安全状態までは証明しない。

## Follow-up

- Authority応答のoperation相関契約と、送信済みResultの応答到着前にSessionが無効化された場合の契約を提示する。262行と986行の判定に必要。
- 268行または849行を削除する場合は、各CASEに記載した操作固有の検査を代替テストへ移してから検証する。
