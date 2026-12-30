<script lang="ts">
  import { axyloLine } from "@axylo/svelte";
  import { activeUsers, ranges, type Range } from "./data";
  import { features } from "./features";

  let range = $state<Range>(26);
  const options = $derived(activeUsers(range));
</script>

<main>
  <header>
    <h1>Weekly active users</h1>
    <div class="ranges" role="group" aria-label="Range">
      {#each ranges as value (value)}
        <button type="button" aria-pressed={value === range} onclick={() => (range = value)}>{value} weeks</button>
      {/each}
    </div>
  </header>
  <div class="chart" use:axyloLine={{ options, features }}></div>
</main>
