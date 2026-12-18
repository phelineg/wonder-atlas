# Wonder Atlas audio

Run `node tools/narrate.mjs estimate` with Node 22.14 or newer. This lists the number of clips and the estimated cost at standard Flash API rates without contacting ElevenLabs. A custom voice multiplier can raise the actual cost. Set a limit on the restricted Text to Speech key in ElevenLabs.

On Windows, double-click **Preview voices.cmd** in the project folder. This prompts for a masked key in a temporary process and opens a local listening page after generating up to three Earth clips. The preview, clips and partial downloads stay in the ignored `.qa/narration/` directory. Only the scripts and voice IDs belong in source control. Keep the key out of the repository, including any env files.

The recordings use a base speed of 0.92. Both the preview and app play French about 5.4% faster with pitch preservation. English and Swedish play at the recorded speed.

## After reviewing the voices

On Windows, double-click **Record all voices.cmd** to open the recording dialog. Check the estimated cost, paste the key into the masked field and select **Record voices**. The key stays in process memory for this run. The window shows progress and stays open on errors. You can stop and resume with the same launcher. Once the recordings are complete, it builds the offline bundles locally. Publishing is a separate step.

For a complete recording session, set `ELEVENLABS_API_KEY` privately in the current process. Run `node tools/narrate.mjs generate --confirm-full` only after checking the estimate and credit cap. This spends credits. Run it again to resume. Completed clips are reused by the hash of the voice ID, format, settings and text. If a network failure interrupted a paid request, check the provider history before repeating it.

Run `node tools/narrate.mjs pack` to build the offline bundles from the complete local cache. This does not call ElevenLabs. The only audio assets to publish are the three current `docs/voice-*.bin` files and the updated index and worker. Review and remove obsolete bundles from the release before publishing. Rerun the browser tests online and offline. Test the speed and pronunciation on an iPad. The browser voice remains available when a clip is missing.

The language order in `script.mjs` matches the language selector. Add new narration to this inventory when adding a section. The first map key is the in-app text and the second is the recording script. Edit the latter for pronunciation without changing the displayed text.
