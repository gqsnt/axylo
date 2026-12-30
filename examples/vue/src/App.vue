<script setup lang="ts">
import { computed, ref } from "vue";
import { AxyloLine } from "@axylo/vue";
import { activeUsers, ranges, type Range } from "./data";
import { features } from "./features";

const range = ref<Range>(26);
const options = computed(() => activeUsers(range.value));
</script>

<template>
  <main>
    <header>
      <h1>Weekly active users</h1>
      <div class="ranges" role="group" aria-label="Range">
        <button v-for="value in ranges" :key="value" type="button" :aria-pressed="value === range" @click="range = value">
          {{ value }} weeks
        </button>
      </div>
    </header>
    <AxyloLine class="chart" :options="options" :features="features" />
  </main>
</template>
